using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using DikshiSupport.Net.DBCONNECTION;
using DikshiSupport.Net.Services;
using Microsoft.Data.SqlClient;

namespace DikshiSupport.Net.Data;

public sealed class ChatDb
{
    private readonly string _connStr;
    private readonly SemaphoreSlim _initLock = new(1, 1);
    private bool _initialized;

    public ChatDb(AppConfig config)
    {
        _connStr = config.ConnectionString;
    }

    private async Task<SqlConnection> OpenAsync()
    {
        var conn = DBHELPER.CreateConnection(_connStr);
        await conn.OpenAsync();
        return conn;
    }

    private static SqlCommand BuildCommand(SqlConnection conn, string sql, object?[]? args)
    {
        var cmd = conn.CreateCommand();
        if (args is { Length: > 0 })
        {
            int idx = 0;
            sql = Regex.Replace(sql, @"\?", _ =>
            {
                var pName = $"@p{idx}";
                cmd.Parameters.AddWithValue(pName, args[idx] ?? DBNull.Value);
                idx++;
                return pName;
            });
        }
        cmd.CommandText = sql;
        return cmd;
    }

    public async Task<List<Dictionary<string, object?>>> QueryAllAsync(string sql, params object?[] args)
    {
        await using var conn = await OpenAsync();
        await using var cmd = BuildCommand(conn, sql, args);
        await using var reader = await cmd.ExecuteReaderAsync();
        var list = new List<Dictionary<string, object?>>();
        while (await reader.ReadAsync())
        {
            var row = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);
            for (int i = 0; i < reader.FieldCount; i++)
            {
                var val = reader.GetValue(i);
                row[reader.GetName(i)] = val is DBNull ? null : val;
            }
            list.Add(row);
        }
        return list;
    }

    public async Task<Dictionary<string, object?>?> QueryOneAsync(string sql, params object?[] args)
    {
        var rows = await QueryAllAsync(sql, args);
        return rows.Count > 0 ? rows[0] : null;
    }

    public async Task<(int Changes, long? LastId)> ExecuteAsync(string sql, params object?[] args)
    {
        await using var conn = await OpenAsync();
        await using var cmd = BuildCommand(conn, sql, args);
        if (sql.Contains("OUTPUT INSERTED.", StringComparison.OrdinalIgnoreCase))
        {
            var scalar = await cmd.ExecuteScalarAsync();
            long? id = scalar is null or DBNull ? null : Convert.ToInt64(scalar);
            return (1, id);
        }
        var changes = await cmd.ExecuteNonQueryAsync();
        return (changes, null);
    }

    public async Task EnsureInitializedAsync()
    {
        if (_initialized) return;
        await _initLock.WaitAsync();
        try
        {
            if (_initialized) return;
            await using var conn = await OpenAsync();
            await using var cmd = conn.CreateCommand();
            cmd.CommandText = SchemaSql;
            await cmd.ExecuteNonQueryAsync();

            var countRow = await QueryOneAsync("SELECT COUNT(*) AS c FROM dbo.team_members");
            if (ToLong(countRow?["c"]) == 0)
            {
                for (int i = 1; i <= 5; i++)
                {
                    await ExecuteAsync(
                        "IF NOT EXISTS (SELECT 1 FROM dbo.team_members WHERE name = ?) INSERT INTO dbo.team_members (name) VALUES (?)",
                        $"Member {i}", $"Member {i}");
                }
            }
            var devCountRow = await QueryOneAsync("SELECT COUNT(*) AS c FROM dbo.developer_members");
            if (ToLong(devCountRow?["c"]) == 0)
            {
                for (int i = 1; i <= 3; i++)
                {
                    await ExecuteAsync(
                        "IF NOT EXISTS (SELECT 1 FROM dbo.developer_members WHERE name = ?) INSERT INTO dbo.developer_members (name) VALUES (?)",
                        $"Developer {i}", $"Developer {i}");
                }
            }
            _initialized = true;
        }
        finally
        {
            _initLock.Release();
        }
    }

    private const string NowUtc = "CONVERT(NVARCHAR(19), GETUTCDATE(), 120)";
    public static string NormalizeEmail(string? email) => (email ?? "").Trim().ToLowerInvariant();
    public static long ToLong(object? v, long fallback = 0) => v is null ? fallback : Convert.ToInt64(v);
    public static int ToInt(object? v, int fallback = 0) => v is null ? fallback : Convert.ToInt32(v);
    public static string ToStr(object? v, string fallback = "") => v?.ToString() ?? fallback;

    public async Task<Dictionary<string, object?>> UpsertUserAsync(string email, string? name, string? phone = "", string? shopName = "", string? location = "")
    {
        await EnsureInitializedAsync();
        var cleanEmail = NormalizeEmail(email);
        var cleanName = string.IsNullOrWhiteSpace(name) ? cleanEmail.Split('@')[0] : name.Trim();
        var cleanPhone = (phone ?? "").Trim();
        var cleanShop = (shopName ?? "").Trim();
        var cleanLoc = (location ?? "").Trim();

        var existing = await QueryOneAsync("SELECT * FROM dbo.users WHERE email = ?", cleanEmail);
        if (existing is not null)
        {
            await ExecuteAsync(
                $@"UPDATE dbo.users SET name = ?,
                   phone = COALESCE(NULLIF(?, ''), phone),
                   shop_name = COALESCE(NULLIF(?, ''), shop_name),
                   location = COALESCE(NULLIF(?, ''), location),
                   last_seen = {NowUtc}
                   WHERE id = ?",
                cleanName, cleanPhone, cleanShop, cleanLoc, existing["id"]);
            return (await QueryOneAsync("SELECT * FROM dbo.users WHERE id = ?", existing["id"]))!;
        }

        var (_, id) = await ExecuteAsync(
            "INSERT INTO dbo.users (email, name, phone, shop_name, location) OUTPUT INSERTED.id VALUES (?, ?, ?, ?, ?)",
            cleanEmail, cleanName, cleanPhone, cleanShop, cleanLoc);
        return (await QueryOneAsync("SELECT * FROM dbo.users WHERE id = ?", id))!;
    }

    public async Task UpdateUserLastSeenAsync(long userId)
    {
        await EnsureInitializedAsync();
        await ExecuteAsync($"UPDATE dbo.users SET last_seen = {NowUtc} WHERE id = ?", userId);
    }

    public async Task<Dictionary<string, object?>?> GetUserByIdAsync(long userId)
    {
        await EnsureInitializedAsync();
        return await QueryOneAsync("SELECT * FROM dbo.users WHERE id = ?", userId);
    }

    public async Task<Dictionary<string, object?>?> GetUserByEmailAsync(string email)
    {
        await EnsureInitializedAsync();
        return await QueryOneAsync("SELECT * FROM dbo.users WHERE email = ?", NormalizeEmail(email));
    }

    public async Task<Dictionary<string, object?>?> UpdateUserProfileAsync(long userId, string? name, string? phone, string? shopName, string? avatarUrl, string? location = null)
    {
        await EnsureInitializedAsync();
        var existing = await GetUserByIdAsync(userId);
        if (existing is null) return null;
        var nextName = string.IsNullOrWhiteSpace(name) ? ToStr(existing["name"]) : name.Trim();
        var nextPhone = phone is null ? ToStr(existing["phone"]) : phone.Trim();
        var nextShop = shopName is null ? ToStr(existing["shop_name"]) : shopName.Trim();
        var nextAvatar = avatarUrl is null ? ToStr(existing["avatar_url"]) : avatarUrl.Trim();
        var nextLoc = location is null ? ToStr(existing["location"]) : location.Trim();

        await ExecuteAsync(
            "UPDATE dbo.users SET name = ?, phone = ?, shop_name = ?, avatar_url = ?, location = ? WHERE id = ?",
            nextName, nextPhone, nextShop, nextAvatar, nextLoc, userId);
        return await GetUserByIdAsync(userId);
    }

    public async Task<Dictionary<string, object?>?> EnsureAdminProfileAsync(string email, string password, string name = "Support Team")
    {
        await EnsureInitializedAsync();
        var cleanEmail = NormalizeEmail(email);
        var existing = await QueryOneAsync("SELECT * FROM dbo.admin_profile WHERE id = 1");
        if (existing is null)
        {
            await ExecuteAsync(
                "INSERT INTO dbo.admin_profile (id, email, name, password) VALUES (1, ?, ?, ?)",
                cleanEmail, name.Trim(), password);
            return await QueryOneAsync("SELECT * FROM dbo.admin_profile WHERE id = 1");
        }
        return existing;
    }

    public async Task<Dictionary<string, object?>?> GetAdminProfileAsync()
    {
        await EnsureInitializedAsync();
        return await QueryOneAsync("SELECT id, email, name, avatar_url, password FROM dbo.admin_profile WHERE id = 1");
    }

    public async Task<Dictionary<string, object?>?> UpdateAdminProfileAsync(string? name, string? avatarUrl, string? email, string? password)
    {
        await EnsureInitializedAsync();
        var existing = await QueryOneAsync("SELECT * FROM dbo.admin_profile WHERE id = 1");
        if (existing is null) return null;
        var nextName = string.IsNullOrWhiteSpace(name) ? ToStr(existing["name"]) : name.Trim();
        var nextEmail = string.IsNullOrWhiteSpace(email) ? ToStr(existing["email"]) : NormalizeEmail(email);
        var nextAvatar = avatarUrl is null ? ToStr(existing["avatar_url"]) : avatarUrl.Trim();
        var nextPassword = string.IsNullOrEmpty(password) ? ToStr(existing["password"]) : password;
        await ExecuteAsync(
            "UPDATE dbo.admin_profile SET name = ?, email = ?, avatar_url = ?, password = ? WHERE id = 1",
            nextName, nextEmail, nextAvatar, nextPassword);
        return await QueryOneAsync("SELECT id, email, name, avatar_url FROM dbo.admin_profile WHERE id = 1");
    }

    public async Task SaveOtpAsync(string email, string? name, string? phone, string? shopName, string code, long ttlMs = 600_000, string? location = "")
    {
        await EnsureInitializedAsync();
        var cleanEmail = NormalizeEmail(email);
        var cleanName = string.IsNullOrWhiteSpace(name) ? cleanEmail.Split('@')[0] : name.Trim();
        var expiresAt = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() + ttlMs;
        await ExecuteAsync(
            @"MERGE dbo.otp_codes AS t
              USING (SELECT ? AS email, ? AS name, ? AS phone, ? AS shop_name, ? AS location, ? AS code, ? AS expires_at) AS s
              ON t.email = s.email
              WHEN MATCHED THEN UPDATE SET name = s.name, phone = s.phone, shop_name = s.shop_name, location = s.location, code = s.code, expires_at = s.expires_at
              WHEN NOT MATCHED THEN INSERT (email, name, phone, shop_name, location, code, expires_at) VALUES (s.email, s.name, s.phone, s.shop_name, s.location, s.code, s.expires_at);",
            cleanEmail, cleanName, (phone ?? "").Trim(), (shopName ?? "").Trim(), (location ?? "").Trim(), code, expiresAt);
    }

    public async Task<(bool Ok, string Reason, Dictionary<string, object?>? User)> VerifyOtpAsync(string email, string code)
    {
        await EnsureInitializedAsync();
        var cleanEmail = NormalizeEmail(email);
        var row = await QueryOneAsync("SELECT * FROM dbo.otp_codes WHERE email = ?", cleanEmail);
        if (row is null) return (false, "No verification code requested for this email.", null);
        if (DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() > ToLong(row["expires_at"]))
        {
            await ExecuteAsync("DELETE FROM dbo.otp_codes WHERE email = ?", cleanEmail);
            return (false, "Verification code expired. Please request a new one.", null);
        }
        if (ToStr(row["code"]) != code.Trim())
            return (false, "Invalid 6-digit verification code.", null);

        await ExecuteAsync("DELETE FROM dbo.otp_codes WHERE email = ?", cleanEmail);
        var user = await UpsertUserAsync(cleanEmail, ToStr(row["name"]), ToStr(row["phone"]), ToStr(row["shop_name"]), ToStr(row["location"]));
        return (true, "", user);
    }

    public async Task<Dictionary<string, object?>> AddMessageAsync(
        long userId, string senderRole, string? body, string status = "sent",
        string msgType = "text", string fileUrl = "", string fileName = "", string fileMime = "",
        string senderName = "", long? replyToId = null, string? replyToSender = "", string? replyToBody = "")
    {
        await EnsureInitializedAsync();
        var cleanBody = (body ?? "").Trim();
        if (string.IsNullOrEmpty(cleanBody) && string.IsNullOrEmpty(fileUrl))
            throw new InvalidOperationException("Message body or attachment is required");

        var cleanReplySender = (replyToSender ?? "").Trim();
        var cleanReplyBody = (replyToBody ?? "").Trim();
        if (cleanReplyBody.Length > 500) cleanReplyBody = cleanReplyBody[..500];

        var (_, id) = await ExecuteAsync(
            @"INSERT INTO dbo.messages (user_id, sender_role, sender_name, body, status, msg_type, file_url, file_name, file_mime, reply_to_id, reply_to_sender, reply_to_body)
              OUTPUT INSERTED.id
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            userId, senderRole, (senderName ?? "").Trim(), cleanBody, status, msgType, fileUrl ?? "", fileName ?? "", fileMime ?? "",
            replyToId, cleanReplySender, cleanReplyBody);

        var saved = (await QueryOneAsync("SELECT * FROM dbo.messages WHERE id = ?", id))!;
        var enriched = await AttachStaffTeamLabelsAsync([saved]);
        return enriched[0];
    }

    public async Task<List<Dictionary<string, object?>>> AttachStaffTeamLabelsAsync(List<Dictionary<string, object?>> messages)
    {
        if (messages.Count == 0) return messages;
        var devRows = await QueryAllAsync("SELECT name FROM dbo.developer_members");
        var hwRows = await QueryAllAsync("SELECT name FROM dbo.hardware_members");
        var devNames = devRows.Select(r => ToStr(r["name"]).Trim()).Where(s => s.Length > 0).ToHashSet(StringComparer.OrdinalIgnoreCase);
        devNames.Add("Developer");
        var hwNames = hwRows.Select(r => ToStr(r["name"]).Trim()).Where(s => s.Length > 0).ToHashSet(StringComparer.OrdinalIgnoreCase);
        hwNames.Add("Hardware Team");
        hwNames.Add("Field Service");

        foreach (var m in messages)
        {
            if (ToStr(m["sender_role"]) != "admin") continue;
            var sName = ToStr(m["sender_name"]).Trim();
            if (devNames.Contains(sName)) m["sender_team"] = "Tech Support";
            else if (hwNames.Contains(sName)) m["sender_team"] = "hardware";
            else if (sName.Equals("Admin", StringComparison.OrdinalIgnoreCase)) m["sender_team"] = "admin";
            else m["sender_team"] = "support";
        }
        return messages;
    }

    public async Task<List<Dictionary<string, object?>>> GetMessagesForUserAsync(long userId)
    {
        await EnsureInitializedAsync();
        var rows = await QueryAllAsync("SELECT * FROM dbo.messages WHERE user_id = ? ORDER BY id ASC", userId);
        return await AttachStaffTeamLabelsAsync(rows);
    }

    public async Task<(bool Ok, string Reason, Dictionary<string, object?>? Message, string OldFileUrl)> DeleteMessageForEveryoneAsync(long messageId, string actorRole, long? actorUserId = null)
    {
        await EnsureInitializedAsync();
        var existing = await QueryOneAsync("SELECT * FROM dbo.messages WHERE id = ?", messageId);
        if (existing is null) return (false, "Message not found", null, "");
        if (actorRole == "user")
        {
            if (ToLong(existing["user_id"]) != actorUserId || ToStr(existing["sender_role"]) != "user")
                return (false, "You can only delete your own messages", null, "");
        }
        else if (actorRole is "admin" or "support" or "developer" or "hardware")
        {
            if (ToStr(existing["sender_role"]) != "admin")
                return (false, "You can only delete team messages", null, "");
        }
        else return (false, "Unauthorized", null, "");

        var oldFileUrl = ToStr(existing["file_url"]);
        await ExecuteAsync(
            "UPDATE dbo.messages SET deleted_for_everyone = 1, body = '', msg_type = 'text', file_url = '', file_name = '', file_mime = '' WHERE id = ?",
            messageId);
        var updated = await QueryOneAsync("SELECT * FROM dbo.messages WHERE id = ?", messageId);
        return (true, "", updated, oldFileUrl);
    }

    public async Task<(bool Ok, string Reason, List<string> FileUrls)> DeleteConversationForAdminAsync(long userId)
    {
        await EnsureInitializedAsync();
        var existing = await GetUserByIdAsync(userId);
        if (existing is null) return (false, "Conversation not found", []);
        var files = await QueryAllAsync("SELECT file_url FROM dbo.messages WHERE user_id = ? AND file_url <> ''", userId);
        var fileUrls = files.Select(f => ToStr(f["file_url"])).Where(u => u.StartsWith("/uploads/", StringComparison.Ordinal)).ToList();
        await ExecuteAsync("DELETE FROM dbo.users WHERE id = ?", userId);
        return (true, "", fileUrls);
    }

    public async Task<int> MarkUserMessagesAsReadAsync(long userId)
    {
        await EnsureInitializedAsync();
        var (changes, _) = await ExecuteAsync(
            "UPDATE dbo.messages SET status = 'read' WHERE user_id = ? AND sender_role = 'user' AND status <> 'read'",
            userId);
        return changes;
    }

    public async Task<int> MarkMessagesReadAsync(long userId, string readerRole)
    {
        await EnsureInitializedAsync();
        if (readerRole == "admin")
        {
            var (changes, _) = await ExecuteAsync(
                "UPDATE dbo.messages SET status = 'read' WHERE user_id = ? AND sender_role = 'user' AND status <> 'read'",
                userId);
            return changes;
        }
        else
        {
            var (changes, _) = await ExecuteAsync(
                "UPDATE dbo.messages SET status = 'read' WHERE user_id = ? AND sender_role = 'admin' AND status <> 'read'",
                userId);
            return changes;
        }
    }

    public async Task<List<Dictionary<string, object?>>> GetConversationsForAdminAsync()
    {
        await EnsureInitializedAsync();
        var rows = await QueryAllAsync(@"
            SELECT
              u.id AS user_id, u.email, u.name, u.phone, u.shop_name, u.assigned_to, u.avatar_url, u.location, u.chat_status,
              u.escalated_to_dev, u.escalation_note, u.assigned_dev, u.escalated_by,
              u.escalated_to_hw, u.hw_note, u.assigned_hw, u.hw_escalated_by,
              u.customer_query, u.dev_done_note, u.hw_done_note,
              u.escalated_to_admin, u.admin_note, u.admin_escalated_by, u.admin_done_note,
              u.last_seen, u.created_at,
              m.body AS last_message, m.msg_type AS last_msg_type, m.file_name AS last_file_name,
              m.deleted_for_everyone AS last_deleted, m.sender_role AS last_sender_role, m.created_at AS last_message_at,
              (SELECT STRING_AGG(d.sender_name, ',') FROM (SELECT DISTINCT hm.sender_name FROM dbo.messages hm WHERE hm.user_id = u.id AND hm.sender_role = 'admin' AND hm.sender_name <> '') d) AS handled_by,
              (SELECT COUNT(*) FROM dbo.messages um WHERE um.user_id = u.id AND um.sender_role = 'user' AND um.status <> 'read') AS unread_count
            FROM dbo.users u
            LEFT JOIN dbo.messages m ON m.id = (SELECT TOP 1 id FROM dbo.messages WHERE user_id = u.id ORDER BY id DESC)
            ORDER BY COALESCE(m.id, 0) DESC, u.id DESC");
        foreach (var r in rows)
        {
            r["unread_count"] = ToLong(r["unread_count"]);
            var hb = ToStr(r["handled_by"]);
            r["handled_members"] = string.IsNullOrEmpty(hb)
                ? Array.Empty<string>()
                : hb.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        }
        return rows;
    }

    public async Task<List<Dictionary<string, object?>>> GetConversationsForDeveloperAsync() =>
        (await GetConversationsForAdminAsync()).Where(c => ToInt(c["escalated_to_dev"]) == 1).ToList();

    public async Task<List<Dictionary<string, object?>>> GetConversationsForHardwareAsync() =>
        (await GetConversationsForAdminAsync()).Where(c => ToInt(c["escalated_to_hw"]) == 1).ToList();

    private async Task<bool> IsMemberInUseAsync(string table, string userCol, string name)
    {
        var assigned = await QueryOneAsync($"SELECT COUNT(*) AS c FROM dbo.users WHERE {userCol} = ?", name);
        var chatted = await QueryOneAsync("SELECT COUNT(*) AS c FROM dbo.messages WHERE sender_role = 'admin' AND sender_name = ?", name);
        return ToLong(assigned?["c"]) > 0 || ToLong(chatted?["c"]) > 0;
    }

    private async Task<List<Dictionary<string, object?>>> GetStaffMembersAsync(string table, string userCol)
    {
        await EnsureInitializedAsync();
        var rows = await QueryAllAsync($"SELECT id, name, email FROM dbo.{table} ORDER BY id ASC");
        foreach (var m in rows) m["in_use"] = await IsMemberInUseAsync(table, userCol, ToStr(m["name"]));
        return rows;
    }

    private async Task<(bool Ok, string Reason, Dictionary<string, object?>? Member, List<Dictionary<string, object?>> Members)> AddStaffMemberAsync(
        string table, string userCol, string label, string name, string email, string password)
    {
        await EnsureInitializedAsync();
        var cleanName = name.Trim();
        var cleanEmail = NormalizeEmail(email);
        if (string.IsNullOrEmpty(cleanName)) return (false, $"{label} name is required.", null, []);
        if (await QueryOneAsync($"SELECT id FROM dbo.{table} WHERE LOWER(name) = LOWER(?)", cleanName) is not null)
            return (false, $"A {label.ToLowerInvariant()} with this name already exists.", null, []);
        if (!string.IsNullOrEmpty(cleanEmail) && await QueryOneAsync($"SELECT id FROM dbo.{table} WHERE LOWER(email) = LOWER(?)", cleanEmail) is not null)
            return (false, $"A {label.ToLowerInvariant()} with this email already exists.", null, []);

        await ExecuteAsync($"INSERT INTO dbo.{table} (name, email, password) VALUES (?, ?, ?)", cleanName, cleanEmail, password);
        var created = await QueryOneAsync($"SELECT id, name, email FROM dbo.{table} WHERE LOWER(name) = LOWER(?)", cleanName);
        return (true, "", created, await GetStaffMembersAsync(table, userCol));
    }

    private async Task<(bool Ok, string Reason, List<Dictionary<string, object?>> Members)> RemoveStaffMemberAsync(string table, string userCol, string label, long id)
    {
        await EnsureInitializedAsync();
        var member = await QueryOneAsync($"SELECT id, name FROM dbo.{table} WHERE id = ?", id);
        if (member is null) return (false, $"{label} not found.", []);
        var name = ToStr(member["name"]);
        if (await IsMemberInUseAsync(table, userCol, name))
            return (false, $"Cannot remove \"{name}\" because they are assigned to or have replied in a conversation.", []);
        await ExecuteAsync($"DELETE FROM dbo.{table} WHERE id = ?", id);
        return (true, "", await GetStaffMembersAsync(table, userCol));
    }

    private async Task<Dictionary<string, object?>?> AuthenticateStaffMemberAsync(string table, string email, string password)
    {
        await EnsureInitializedAsync();
        var cleanEmail = NormalizeEmail(email);
        if (string.IsNullOrEmpty(cleanEmail) || string.IsNullOrEmpty(password)) return null;
        var row = await QueryOneAsync($"SELECT * FROM dbo.{table} WHERE LOWER(email) = LOWER(?) AND email <> ''", cleanEmail);
        if (row is null || ToStr(row["password"]) != password) return null;
        return new Dictionary<string, object?> { ["id"] = row["id"], ["name"] = row["name"], ["email"] = row["email"] };
    }

    public Task<List<Dictionary<string, object?>>> GetTeamMembersAsync() => GetStaffMembersAsync("team_members", "assigned_to");
    public Task<(bool Ok, string Reason, Dictionary<string, object?>? Member, List<Dictionary<string, object?>> Members)> AddTeamMemberAsync(string name, string email = "", string password = "") => AddStaffMemberAsync("team_members", "assigned_to", "Member", name, email, password);
    public Task<(bool Ok, string Reason, List<Dictionary<string, object?>> Members)> RemoveTeamMemberAsync(long id) => RemoveStaffMemberAsync("team_members", "assigned_to", "Member", id);
    public Task<Dictionary<string, object?>?> AuthenticateTeamMemberAsync(string email, string password) => AuthenticateStaffMemberAsync("team_members", email, password);

    public Task<List<Dictionary<string, object?>>> GetDeveloperMembersAsync() => GetStaffMembersAsync("developer_members", "assigned_dev");
    public Task<(bool Ok, string Reason, Dictionary<string, object?>? Member, List<Dictionary<string, object?>> Members)> AddDeveloperMemberAsync(string name, string email = "", string password = "") => AddStaffMemberAsync("developer_members", "assigned_dev", "Developer", name, email, password);
    public Task<(bool Ok, string Reason, List<Dictionary<string, object?>> Members)> RemoveDeveloperMemberAsync(long id) => RemoveStaffMemberAsync("developer_members", "assigned_dev", "Developer", id);
    public Task<Dictionary<string, object?>?> AuthenticateDeveloperMemberAsync(string email, string password) => AuthenticateStaffMemberAsync("developer_members", email, password);

    public Task<List<Dictionary<string, object?>>> GetHardwareMembersAsync() => GetStaffMembersAsync("hardware_members", "assigned_hw");
    public Task<(bool Ok, string Reason, Dictionary<string, object?>? Member, List<Dictionary<string, object?>> Members)> AddHardwareMemberAsync(string name, string email = "", string password = "") => AddStaffMemberAsync("hardware_members", "assigned_hw", "Technician", name, email, password);
    public Task<(bool Ok, string Reason, List<Dictionary<string, object?>> Members)> RemoveHardwareMemberAsync(long id) => RemoveStaffMemberAsync("hardware_members", "assigned_hw", "Technician", id);
    public Task<Dictionary<string, object?>?> AuthenticateHardwareMemberAsync(string email, string password) => AuthenticateStaffMemberAsync("hardware_members", email, password);

    public async Task<(bool Ok, string Reason)> UpdateStaffMemberPasswordAsync(string tableName, long memberId, string newPassword)
    {
        await EnsureInitializedAsync();
        if (tableName is not ("team_members" or "developer_members" or "hardware_members")) return (false, "Invalid team table");
        if (newPassword.Length < 4) return (false, "Password must be at least 4 characters");
        await ExecuteAsync($"UPDATE dbo.{tableName} SET password = ? WHERE id = ?", newPassword, memberId);
        return (true, "");
    }

    public async Task<(bool Ok, string Reason, string AssignedTo)> AssignConversationAsync(long userId, string? assignedTo)
    {
        await EnsureInitializedAsync();
        var existing = await GetUserByIdAsync(userId);
        if (existing is null) return (false, "Conversation not found", "");
        var clean = (assignedTo ?? "").Trim();
        await ExecuteAsync("UPDATE dbo.users SET assigned_to = ? WHERE id = ?", clean, userId);
        await LogActivityAsync(userId, ToStr(existing["name"]), ToStr(existing["shop_name"]), "assigned",
            string.IsNullOrEmpty(clean) ? "Unassigned" : clean,
            string.IsNullOrEmpty(clean) ? "Cleared assignment (Unassigned)" : $"Assigned chat to {clean}");
        return (true, "", clean);
    }

    public async Task<(bool Ok, string Reason, string AssignedDev)> AssignDeveloperConversationAsync(long userId, string? assignedDev)
    {
        await EnsureInitializedAsync();
        var existing = await GetUserByIdAsync(userId);
        if (existing is null) return (false, "Conversation not found", "");
        var clean = (assignedDev ?? "").Trim();
        await ExecuteAsync("UPDATE dbo.users SET assigned_dev = ? WHERE id = ?", clean, userId);
        await LogActivityAsync(userId, ToStr(existing["name"]), ToStr(existing["shop_name"]), "assigned",
            string.IsNullOrEmpty(clean) ? "Unassigned Dev" : clean,
            string.IsNullOrEmpty(clean) ? "Cleared developer assignment" : $"Assigned to developer {clean}");
        return (true, "", clean);
    }

    public async Task<(bool Ok, string Reason, string AssignedHw)> AssignHardwareConversationAsync(long userId, string? assignedHw)
    {
        await EnsureInitializedAsync();
        var existing = await GetUserByIdAsync(userId);
        if (existing is null) return (false, "Conversation not found", "");
        var clean = (assignedHw ?? "").Trim();
        await ExecuteAsync("UPDATE dbo.users SET assigned_hw = ? WHERE id = ?", clean, userId);
        await LogActivityAsync(userId, ToStr(existing["name"]), ToStr(existing["shop_name"]), "assigned",
            string.IsNullOrEmpty(clean) ? "Unassigned Tech" : clean,
            string.IsNullOrEmpty(clean) ? "Cleared hardware assignment" : $"Hardware/Field assigned to {clean}");
        return (true, "", clean);
    }

    public async Task<(bool Ok, string Reason, string ChatStatus, string HistoryNote)> UpdateConversationStatusAsync(long userId, string? chatStatus, string? historyNote = "")
    {
        await EnsureInitializedAsync();
        var existing = await GetUserByIdAsync(userId);
        if (existing is null) return (false, "Conversation not found", "", "");
        var clean = (chatStatus ?? "").Trim().ToLowerInvariant();
        if (clean is not ("open" or "pending" or "resolved")) return (false, "Invalid status. Use open, pending, or resolved.", "", "");
        var cleanNote = (historyNote ?? "").Trim();
        if (clean == "resolved" && !string.IsNullOrEmpty(cleanNote))
            await ExecuteAsync("UPDATE dbo.users SET chat_status = ?, history_note = ? WHERE id = ?", clean, cleanNote, userId);
        else
            await ExecuteAsync("UPDATE dbo.users SET chat_status = ? WHERE id = ?", clean, userId);

        var label = char.ToUpper(clean[0]) + clean[1..];
        var details = clean == "resolved" && !string.IsNullOrEmpty(cleanNote) ? $"Resolved: {cleanNote}" : $"Status changed to {label}";
        await LogActivityAsync(userId, ToStr(existing["name"]), ToStr(existing["shop_name"]), "status",
            string.IsNullOrEmpty(ToStr(existing["assigned_to"])) ? "Support Team" : ToStr(existing["assigned_to"]), details);
        return (true, "", clean, cleanNote);
    }

    public async Task<(bool Reopened, Dictionary<string, object?>? User)> ReopenResolvedConversationIfNeededAsync(long userId)
    {
        await EnsureInitializedAsync();
        var existing = await GetUserByIdAsync(userId);
        if (existing is null || ToStr(existing["chat_status"]) != "resolved") return (false, existing);
        await ExecuteAsync(
            @"UPDATE dbo.users SET chat_status = 'pending', assigned_to = '', assigned_dev = '', assigned_hw = '',
              escalated_to_dev = 0, escalation_note = '', escalated_to_hw = 0, hw_note = '',
              escalated_to_admin = 0, admin_note = '', dev_done_note = '', hw_done_note = '', admin_done_note = '',
              customer_query = '', history_note = '' WHERE id = ?", userId);
        await LogActivityAsync(userId, ToStr(existing["name"]), ToStr(existing["shop_name"]), "status", "Customer",
            "Customer replied after Resolved — reopened as Pending & Unassigned");
        return (true, await GetUserByIdAsync(userId));
    }

    public async Task<(bool Ok, string Reason, int Flag, string Note, string Dev, string By)> EscalateConversationToDevAsync(long userId, bool escalated, string note = "", string assignedDev = "", string escalatedBy = "")
    {
        await EnsureInitializedAsync();
        var existing = await GetUserByIdAsync(userId);
        if (existing is null) return (false, "Conversation not found", 0, "", "", "");
        var cleanNote = escalated ? note.Trim() : "";
        var cleanDev = escalated ? (string.IsNullOrWhiteSpace(assignedDev) ? ToStr(existing["assigned_dev"]) : assignedDev).Trim() : "";
        var cleanBy = escalated ? (string.IsNullOrWhiteSpace(escalatedBy) ? (string.IsNullOrWhiteSpace(ToStr(existing["assigned_to"])) ? "Support Team" : ToStr(existing["assigned_to"])) : escalatedBy).Trim() : "";
        if (escalated)
        {
            var nextQuery = string.IsNullOrEmpty(ToStr(existing["customer_query"])) ? cleanNote : ToStr(existing["customer_query"]);
            await ExecuteAsync("UPDATE dbo.users SET escalated_to_dev = 1, escalation_note = ?, assigned_dev = ?, escalated_by = ?, dev_done_note = '', customer_query = ? WHERE id = ?",
                cleanNote, cleanDev, cleanBy, nextQuery, userId);
        }
        else
        {
            await ExecuteAsync("UPDATE dbo.users SET escalated_to_dev = 0, escalation_note = '', escalated_by = '' WHERE id = ?", userId);
        }
        await LogActivityAsync(userId, ToStr(existing["name"]), ToStr(existing["shop_name"]), "escalated",
            string.IsNullOrEmpty(cleanBy) ? (string.IsNullOrEmpty(ToStr(existing["assigned_to"])) ? "Support Team" : ToStr(existing["assigned_to"])) : cleanBy,
            escalated ? $"Escalated to {(string.IsNullOrEmpty(cleanDev) ? "Developer" : cleanDev)}{(string.IsNullOrEmpty(cleanNote) ? "" : $": {cleanNote}")}" : "Returned from Developer to Support Team");
        return (true, "", escalated ? 1 : 0, cleanNote, cleanDev, cleanBy);
    }

    public async Task<(bool Ok, string Reason, string Note, string ActorName)> CompleteDeveloperEscalationAsync(long userId, string note = "", string actorName = "")
    {
        await EnsureInitializedAsync();
        var existing = await GetUserByIdAsync(userId);
        if (existing is null) return (false, "Conversation not found", "", "");
        var cleanNote = string.IsNullOrWhiteSpace(note) ? "Fixed by Developer" : note.Trim();
        var cleanActor = string.IsNullOrWhiteSpace(actorName) ? (string.IsNullOrWhiteSpace(ToStr(existing["assigned_dev"])) ? "Developer" : ToStr(existing["assigned_dev"])) : actorName.Trim();
        await ExecuteAsync("UPDATE dbo.users SET escalated_to_dev = 0, escalation_note = '', dev_done_note = ?, chat_status = 'pending' WHERE id = ?", cleanNote, userId);
        await LogActivityAsync(userId, ToStr(existing["name"]), ToStr(existing["shop_name"]), "escalated", cleanActor,
            $"Developer completed ({cleanNote}) — awaiting Support final Resolve");
        return (true, "", cleanNote, cleanActor);
    }

    public async Task<(bool Ok, string Reason, int Flag, string Note, string Hw, string By)> EscalateConversationToHardwareAsync(long userId, bool escalated, string note = "", string escalatedBy = "", string assignedHw = "")
    {
        await EnsureInitializedAsync();
        var existing = await GetUserByIdAsync(userId);
        if (existing is null) return (false, "Conversation not found", 0, "", "", "");
        var cleanNote = escalated ? note.Trim() : "";
        var cleanBy = escalated ? (string.IsNullOrWhiteSpace(escalatedBy) ? (string.IsNullOrWhiteSpace(ToStr(existing["assigned_to"])) ? "Support Team" : ToStr(existing["assigned_to"])) : escalatedBy).Trim() : "";
        var cleanHw = escalated ? assignedHw.Trim() : "";
        if (escalated)
        {
            var nextQuery = string.IsNullOrEmpty(ToStr(existing["customer_query"])) ? cleanNote : ToStr(existing["customer_query"]);
            await ExecuteAsync("UPDATE dbo.users SET escalated_to_hw = 1, hw_note = ?, assigned_hw = ?, hw_escalated_by = ?, hw_done_note = '', customer_query = ? WHERE id = ?",
                cleanNote, cleanHw, cleanBy, nextQuery, userId);
        }
        else
        {
            await ExecuteAsync("UPDATE dbo.users SET escalated_to_hw = 0, hw_note = '', hw_escalated_by = '' WHERE id = ?", userId);
        }
        await LogActivityAsync(userId, ToStr(existing["name"]), ToStr(existing["shop_name"]), "hardware",
            string.IsNullOrEmpty(cleanBy) ? (string.IsNullOrEmpty(ToStr(existing["assigned_to"])) ? "Support Team" : ToStr(existing["assigned_to"])) : cleanBy,
            escalated ? $"Sent to {(string.IsNullOrEmpty(cleanHw) ? "Hardware & Field (Open)" : cleanHw)}{(string.IsNullOrEmpty(cleanNote) ? "" : $": {cleanNote}")}" : "Returned from Hardware & Field Service");
        return (true, "", escalated ? 1 : 0, cleanNote, cleanHw, cleanBy);
    }

    public async Task<(bool Ok, string Reason, string Note, string ActorName)> CompleteHardwareEscalationAsync(long userId, string note = "", string actorName = "")
    {
        await EnsureInitializedAsync();
        var existing = await GetUserByIdAsync(userId);
        if (existing is null) return (false, "Conversation not found", "", "");
        var cleanNote = string.IsNullOrWhiteSpace(note) ? "Completed by Field Service" : note.Trim();
        var cleanActor = string.IsNullOrWhiteSpace(actorName) ? (string.IsNullOrWhiteSpace(ToStr(existing["assigned_hw"])) ? "Field Service" : ToStr(existing["assigned_hw"])) : actorName.Trim();
        await ExecuteAsync("UPDATE dbo.users SET escalated_to_hw = 0, hw_note = '', hw_done_note = ?, chat_status = 'pending' WHERE id = ?", cleanNote, userId);
        await LogActivityAsync(userId, ToStr(existing["name"]), ToStr(existing["shop_name"]), "hardware", cleanActor,
            $"Field Service completed ({cleanNote}) — awaiting Support final Resolve");
        return (true, "", cleanNote, cleanActor);
    }

    public async Task<(bool Ok, string Reason, int Flag, string Note, string By)> EscalateConversationToAdminAsync(long userId, bool escalated, string note = "", string escalatedBy = "")
    {
        await EnsureInitializedAsync();
        var existing = await GetUserByIdAsync(userId);
        if (existing is null) return (false, "Conversation not found", 0, "", "");
        var cleanNote = escalated ? note.Trim() : "";
        var cleanBy = escalated ? (string.IsNullOrWhiteSpace(escalatedBy) ? (string.IsNullOrWhiteSpace(ToStr(existing["assigned_to"])) ? "Support Team" : ToStr(existing["assigned_to"])) : escalatedBy).Trim() : "";
        if (escalated)
        {
            var nextQuery = string.IsNullOrEmpty(ToStr(existing["customer_query"])) ? cleanNote : ToStr(existing["customer_query"]);
            await ExecuteAsync("UPDATE dbo.users SET escalated_to_admin = 1, admin_note = ?, admin_escalated_by = ?, admin_done_note = '', customer_query = ? WHERE id = ?",
                cleanNote, cleanBy, nextQuery, userId);
        }
        else
        {
            await ExecuteAsync("UPDATE dbo.users SET escalated_to_admin = 0, admin_note = '', admin_escalated_by = '' WHERE id = ?", userId);
        }
        await LogActivityAsync(userId, ToStr(existing["name"]), ToStr(existing["shop_name"]), "admin_request",
            string.IsNullOrEmpty(cleanBy) ? "Support Team" : cleanBy,
            escalated ? $"Sent to Master Admin{(string.IsNullOrEmpty(cleanNote) ? "" : $": {cleanNote}")}" : "Recalled from Master Admin");
        return (true, "", escalated ? 1 : 0, cleanNote, cleanBy);
    }

    public async Task<(bool Ok, string Reason, string Note, string CustomerName, string ShopName)> CompleteAdminEscalationAsync(long userId, string note = "", string actorName = "Master Admin")
    {
        await EnsureInitializedAsync();
        var existing = await GetUserByIdAsync(userId);
        if (existing is null) return (false, "Conversation not found", "", "", "");
        var cleanNote = string.IsNullOrWhiteSpace(note) ? "Handled by Master Admin" : note.Trim();
        await ExecuteAsync("UPDATE dbo.users SET escalated_to_admin = 0, admin_note = '', admin_done_note = ?, chat_status = 'pending' WHERE id = ?", cleanNote, userId);
        await LogActivityAsync(userId, ToStr(existing["name"]), ToStr(existing["shop_name"]), "admin_done", actorName,
            $"Master Admin completed ({cleanNote}) — awaiting Support final Resolve");
        return (true, "", cleanNote, ToStr(existing["name"]), ToStr(existing["shop_name"]));
    }

    public async Task UpdateCustomerQueryAsync(long userId, string queryText, string actorName = "")
    {
        await EnsureInitializedAsync();
        var existing = await GetUserByIdAsync(userId);
        if (existing is null) return;
        var clean = queryText.Trim();
        await ExecuteAsync("UPDATE dbo.users SET customer_query = ? WHERE id = ?", clean, userId);
        if (!string.IsNullOrEmpty(clean))
        {
            await LogActivityAsync(userId, ToStr(existing["name"]), ToStr(existing["shop_name"]), "status",
                string.IsNullOrWhiteSpace(actorName) ? (string.IsNullOrWhiteSpace(ToStr(existing["assigned_to"])) ? "Support Team" : ToStr(existing["assigned_to"])) : actorName,
                $"Query noted: {clean}");
        }
    }

    public async Task<(bool Ok, string Reason)> UpdateHistoryRowAsync(long userId, string customerQuery, string assignedTo, string assignedDev, string assignedHw, string chatStatus, string historyNote, string actorName)
    {
        await EnsureInitializedAsync();
        var existing = await GetUserByIdAsync(userId);
        if (existing is null) return (false, "Conversation not found");
        var cleanQuery = customerQuery.Trim();
        var cleanSup = assignedTo.Trim();
        var cleanDev = assignedDev.Trim();
        var cleanHw = assignedHw.Trim();
        var cleanStatus = chatStatus.Trim().ToLowerInvariant();
        if (cleanStatus is not ("open" or "pending" or "resolved")) cleanStatus = "open";
        var cleanNote = historyNote.Trim();
        await ExecuteAsync(
            "UPDATE dbo.users SET customer_query = ?, assigned_to = ?, assigned_dev = ?, assigned_hw = ?, chat_status = ?, history_note = ? WHERE id = ?",
            cleanQuery, cleanSup, cleanDev, cleanHw, cleanStatus, cleanNote, userId);

        await LogActivityAsync(userId, ToStr(existing["name"]), ToStr(existing["shop_name"]), "status",
            string.IsNullOrWhiteSpace(actorName) ? "Admin" : actorName.Trim(),
            cleanStatus == "resolved" ? $"Resolved: {(string.IsNullOrEmpty(cleanNote) ? "Marked resolved in History" : cleanNote)}" : $"History edited ({cleanStatus.ToUpperInvariant()}){(string.IsNullOrEmpty(cleanNote) ? "" : $": {cleanNote}")}");

        if (!string.IsNullOrEmpty(cleanQuery) && cleanQuery != ToStr(existing["customer_query"]).Trim())
            await LogActivityAsync(userId, ToStr(existing["name"]), ToStr(existing["shop_name"]), "status", actorName, $"Query noted: {cleanQuery}");
        if (cleanDev != ToStr(existing["assigned_dev"]).Trim())
            await LogActivityAsync(userId, ToStr(existing["name"]), ToStr(existing["shop_name"]), "assigned", string.IsNullOrEmpty(cleanDev) ? "Unassigned Dev" : cleanDev,
                string.IsNullOrEmpty(cleanDev) ? "Cleared developer assignment" : $"Assigned to developer {cleanDev}");
        if (cleanHw != ToStr(existing["assigned_hw"]).Trim())
            await LogActivityAsync(userId, ToStr(existing["name"]), ToStr(existing["shop_name"]), "assigned", string.IsNullOrEmpty(cleanHw) ? "Unassigned Tech" : cleanHw,
                string.IsNullOrEmpty(cleanHw) ? "Cleared hardware assignment" : $"Hardware/Field assigned to {cleanHw}");
        return (true, "");
    }

    public async Task LogActivityAsync(long userId, string? customerName, string? shopName, string eventType, string actorName, string details)
    {
        await EnsureInitializedAsync();
        await ExecuteAsync(
            "INSERT INTO dbo.activity_logs (user_id, customer_name, shop_name, event_type, actor_name, details) VALUES (?, ?, ?, ?, ?, ?)",
            userId, customerName ?? "", shopName ?? "", eventType, actorName, details);
    }

    public async Task<List<Dictionary<string, object?>>> GetActivityLogsAsync(long? userId = null, int limit = 150)
    {
        await EnsureInitializedAsync();
        var lim = Math.Clamp(limit, 1, 300);
        const string threeDaysFilter = "TRY_CONVERT(DATETIME2, a.created_at, 120) >= DATEADD(day, -3, GETUTCDATE())";
        if (userId is > 0)
        {
            return await QueryAllAsync(
                $"SELECT TOP {lim} a.*, u.assigned_to AS current_assigned_to, u.chat_status AS current_status FROM dbo.activity_logs a LEFT JOIN dbo.users u ON u.id = a.user_id WHERE a.user_id = ? AND {threeDaysFilter} ORDER BY a.id DESC",
                userId.Value);
        }
        return await QueryAllAsync(
            $"SELECT TOP {lim} a.*, u.assigned_to AS current_assigned_to, u.chat_status AS current_status FROM dbo.activity_logs a LEFT JOIN dbo.users u ON u.id = a.user_id WHERE {threeDaysFilter} ORDER BY a.id DESC");
    }

    private static long ParseDbTimestampMs(object? val)
    {
        if (val is null) return long.MinValue;
        if (val is DateTime dt) return new DateTimeOffset(DateTime.SpecifyKind(dt, DateTimeKind.Utc)).ToUnixTimeMilliseconds();
        var s = val.ToString() ?? "";
        if (string.IsNullOrWhiteSpace(s)) return long.MinValue;
        var norm = s.Contains('T') ? s : s.Replace(' ', 'T') + "Z";
        return DateTimeOffset.TryParse(norm, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var dto)
            ? dto.ToUnixTimeMilliseconds()
            : long.MinValue;
    }

    private static string ToLocalDayKey(object? val, int tzOffsetMinutes = 330)
    {
        var ms = ParseDbTimestampMs(val);
        if (ms == long.MinValue) return "unknown";
        return DateTimeOffset.FromUnixTimeMilliseconds(ms).AddMinutes(tzOffsetMinutes).ToString("yyyy-MM-dd");
    }

    private static (List<Dictionary<string, object?>> Entries, string ResolvedName) BuildRoleHistoryEntries(
        List<Dictionary<string, object?>> userLogs, string eventType, string completedPhrase,
        string currentName, bool isPending, string pendingNote, bool useSnapshot, string doneNote,
        List<string> senders, Dictionary<string, string> assignNotes)
    {
        var map = new Dictionary<string, Dictionary<string, object?>>(StringComparer.OrdinalIgnoreCase);
        var noteRegex = new Regex($"^{Regex.Escape(completedPhrase)} \\((.*?)\\)");
        foreach (var l in userLogs)
        {
            var det = ToStr(l["details"]);
            if (ToStr(l["event_type"]) == eventType && det.Contains(completedPhrase))
            {
                var actor = ToStr(l["actor_name"]).Trim();
                if (string.IsNullOrEmpty(actor)) continue;
                var m = noteRegex.Match(det);
                map[actor.ToLowerInvariant()] = new Dictionary<string, object?>
                {
                    ["name"] = actor,
                    ["done"] = true,
                    ["note"] = m.Success ? m.Groups[1].Value : "",
                    ["assignNote"] = assignNotes.GetValueOrDefault(actor.ToLowerInvariant(), "")
                };
            }
        }
        if (isPending && !string.IsNullOrEmpty(currentName))
        {
            map[currentName.ToLowerInvariant()] = new Dictionary<string, object?>
            {
                ["name"] = currentName,
                ["done"] = false,
                ["note"] = useSnapshot ? pendingNote : "",
                ["assignNote"] = assignNotes.GetValueOrDefault(currentName.ToLowerInvariant(), useSnapshot ? pendingNote : "")
            };
        }
        else if (!string.IsNullOrEmpty(currentName) && !map.ContainsKey(currentName.ToLowerInvariant()))
        {
            bool hasDoneNote = useSnapshot && !string.IsNullOrEmpty(doneNote);
            if (hasDoneNote || map.Count == 0)
            {
                map[currentName.ToLowerInvariant()] = new Dictionary<string, object?>
                {
                    ["name"] = currentName,
                    ["done"] = hasDoneNote,
                    ["note"] = hasDoneNote ? doneNote : "",
                    ["assignNote"] = assignNotes.GetValueOrDefault(currentName.ToLowerInvariant(), "")
                };
            }
        }
        var entries = map.Values.ToList();
        var resolved = !string.IsNullOrEmpty(currentName) ? currentName : (entries.Count > 0 ? ToStr(entries[^1]["name"]) : (senders.Count > 0 ? senders[^1] : ""));
        return (entries, resolved);
    }

    public async Task<List<Dictionary<string, object?>>> GetOverallHistoryAsync(string fromIso = "", string toIso = "", int tzOffsetMinutes = 330)
    {
        await EnsureInitializedAsync();
        long? fromMs = DateTimeOffset.TryParse(fromIso, out var fDto) ? fDto.ToUnixTimeMilliseconds() : null;
        long? toMs = DateTimeOffset.TryParse(toIso, out var tDto) ? tDto.ToUnixTimeMilliseconds() : null;

        var users = await QueryAllAsync("SELECT * FROM dbo.users ORDER BY id DESC");
        var devRows = await QueryAllAsync("SELECT name FROM dbo.developer_members");
        var hwRows = await QueryAllAsync("SELECT name FROM dbo.hardware_members");
        var messages = await QueryAllAsync("SELECT id, user_id, sender_role, sender_name, body, msg_type, file_name, deleted_for_everyone, created_at FROM dbo.messages ORDER BY id ASC");
        var logs = await QueryAllAsync("SELECT id, user_id, event_type, actor_name, details, created_at FROM dbo.activity_logs ORDER BY id ASC");

        var devNames = devRows.Select(r => ToStr(r["name"]).Trim()).Where(s => s.Length > 0).ToHashSet(StringComparer.OrdinalIgnoreCase);
        devNames.Add("Developer");
        var hwNames = hwRows.Select(r => ToStr(r["name"]).Trim()).Where(s => s.Length > 0).ToHashSet(StringComparer.OrdinalIgnoreCase);
        hwNames.Add("Hardware Team");
        hwNames.Add("Field Service");

        bool hasRange = fromMs.HasValue || toMs.HasValue;
        bool InRange(object? val)
        {
            if (!hasRange) return true;
            var ms = ParseDbTimestampMs(val);
            if (ms == long.MinValue) return false;
            if (fromMs.HasValue && ms < fromMs.Value) return false;
            if (toMs.HasValue && ms > toMs.Value) return false;
            return true;
        }

        var msgsByUser = new Dictionary<long, List<Dictionary<string, object?>>>();
        var allSendersByUser = new Dictionary<long, List<string>>();
        var rangeSendersByUser = new Dictionary<long, List<string>>();
        foreach (var m in messages)
        {
            var uid = ToLong(m["user_id"]);
            if (!allSendersByUser.TryGetValue(uid, out var allS)) allSendersByUser[uid] = allS = [];
            if (ToStr(m["sender_role"]) == "admin" && !string.IsNullOrWhiteSpace(ToStr(m["sender_name"])))
                allS.Add(ToStr(m["sender_name"]).Trim());
            if (!InRange(m["created_at"])) continue;
            if (!msgsByUser.TryGetValue(uid, out var list)) msgsByUser[uid] = list = [];
            list.Add(m);
            if (ToStr(m["sender_role"]) == "admin" && !string.IsNullOrWhiteSpace(ToStr(m["sender_name"])))
            {
                if (!rangeSendersByUser.TryGetValue(uid, out var rS)) rangeSendersByUser[uid] = rS = [];
                rS.Add(ToStr(m["sender_name"]).Trim());
            }
        }

        var logsByUser = new Dictionary<long, List<Dictionary<string, object?>>>();
        foreach (var l in logs)
        {
            if (!InRange(l["created_at"])) continue;
            var uid = ToLong(l["user_id"]);
            if (!logsByUser.TryGetValue(uid, out var list)) logsByUser[uid] = list = [];
            list.Add(l);
        }

        var rows = new List<Dictionary<string, object?>>();
        foreach (var u in users)
        {
            var uid = ToLong(u["id"]);
            if (!msgsByUser.TryGetValue(uid, out var userMsgs) || userMsgs.Count == 0) continue;
            var allUserLogs = logsByUser.GetValueOrDefault(uid, []);
            var slices = new List<(string? DayKey, List<Dictionary<string, object?>> Msgs, List<Dictionary<string, object?>> Logs, List<string> Senders, bool UseSnap)>();

            if (hasRange)
            {
                slices.Add((null, userMsgs, allUserLogs, rangeSendersByUser.GetValueOrDefault(uid, []), false));
            }
            else
            {
                var msgsByDay = new Dictionary<string, List<Dictionary<string, object?>>>();
                foreach (var m in userMsgs)
                {
                    var dk = ToLocalDayKey(m["created_at"], tzOffsetMinutes);
                    if (!msgsByDay.TryGetValue(dk, out var dl)) msgsByDay[dk] = dl = [];
                    dl.Add(m);
                }
                var logsByDay = new Dictionary<string, List<Dictionary<string, object?>>>();
                foreach (var l in allUserLogs)
                {
                    var dk = ToLocalDayKey(l["created_at"], tzOffsetMinutes);
                    if (!logsByDay.TryGetValue(dk, out var dl)) logsByDay[dk] = dl = [];
                    dl.Add(l);
                }
                bool singleDay = msgsByDay.Count == 1;
                foreach (var (dk, dayMsgs) in msgsByDay)
                {
                    var daySenders = dayMsgs.Where(m => ToStr(m["sender_role"]) == "admin" && !string.IsNullOrWhiteSpace(ToStr(m["sender_name"])))
                        .Select(m => ToStr(m["sender_name"]).Trim()).ToList();
                    slices.Add((dk, dayMsgs, logsByDay.GetValueOrDefault(dk, []), singleDay ? allSendersByUser.GetValueOrDefault(uid, daySenders) : daySenders, singleDay));
                }
            }

            foreach (var (dayKey, rangeMsgs, userLogs, allSenders, useSnap) in slices)
            {
                var supSenders = allSenders.Where(s => !devNames.Contains(s) && !hwNames.Contains(s) && !s.Equals("Admin", StringComparison.OrdinalIgnoreCase)).ToList();
                var devSenders = allSenders.Where(s => devNames.Contains(s)).ToList();
                var hwSenders = allSenders.Where(s => hwNames.Contains(s)).ToList();

                string logQuery = "", logSup = "", logDev = "", logHw = "";
                bool logDevEsc = false, logHwEsc = false, logAdmReq = false;
                var devAssignNotes = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                var hwAssignNotes = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);

                foreach (var l in userLogs)
                {
                    var et = ToStr(l["event_type"]);
                    var det = ToStr(l["details"]);
                    if (et == "status" && det.StartsWith("Query noted: ")) logQuery = det["Query noted: ".Length..].Trim();
                    else if (et == "assigned")
                    {
                        if (det.StartsWith("Assigned chat to ")) logSup = det["Assigned chat to ".Length..].Trim();
                        else if (det.StartsWith("Assigned to developer ")) logDev = det["Assigned to developer ".Length..].Trim();
                        else if (det.StartsWith("Hardware/Field assigned to ")) logHw = det["Hardware/Field assigned to ".Length..].Trim();
                    }
                    else if (et == "escalated")
                    {
                        if (det.StartsWith("Escalated to "))
                        {
                            var rest = det["Escalated to ".Length..];
                            var ci = rest.IndexOf(':');
                            var target = (ci >= 0 ? rest[..ci] : rest).Trim();
                            var notePart = ci >= 0 ? rest[(ci + 1)..].Trim() : "";
                            logDevEsc = true;
                            if (!string.IsNullOrEmpty(target) && target != "Developer" && target != "Developer (Open)")
                            {
                                logDev = target;
                                if (!string.IsNullOrEmpty(notePart)) devAssignNotes[target.ToLowerInvariant()] = notePart;
                            }
                        }
                        else if (det.StartsWith("Returned from Developer") || det.Contains("Developer completed")) logDevEsc = false;
                    }
                    else if (et == "hardware")
                    {
                        if (det.StartsWith("Sent to "))
                        {
                            var rest = det["Sent to ".Length..];
                            var ci = rest.IndexOf(':');
                            var target = (ci >= 0 ? rest[..ci] : rest).Trim();
                            var notePart = ci >= 0 ? rest[(ci + 1)..].Trim() : "";
                            logHwEsc = true;
                            if (!string.IsNullOrEmpty(target) && target != "Hardware & Field (Open)")
                            {
                                logHw = target;
                                if (!string.IsNullOrEmpty(notePart)) hwAssignNotes[target.ToLowerInvariant()] = notePart;
                            }
                        }
                        else if (det.StartsWith("Returned from Hardware") || det.Contains("Field Service completed")) logHwEsc = false;
                    }
                    else if (et == "admin_request") logAdmReq = true;
                    else if (et == "admin_done") logAdmReq = false;
                }

                var supMember = useSnap
                    ? (FirstNonEmpty(ToStr(u["assigned_to"]), logSup, supSenders.LastOrDefault(), allSenders.Contains("Admin") ? "Admin" : "Unassigned"))
                    : (FirstNonEmpty(logSup, supSenders.LastOrDefault(), allSenders.Contains("Admin") ? "Admin" : ToStr(u["assigned_to"]), "Unassigned"));

                bool connDev = (useSnap && (ToInt(u["escalated_to_dev"]) == 1 || !string.IsNullOrEmpty(ToStr(u["assigned_dev"]))))
                    || !string.IsNullOrEmpty(logDev) || userLogs.Any(l => ToStr(l["event_type"]) == "escalated") || devSenders.Count > 0;
                bool connHw = (useSnap && (ToInt(u["escalated_to_hw"]) == 1 || !string.IsNullOrEmpty(ToStr(u["assigned_hw"]))))
                    || !string.IsNullOrEmpty(logHw) || userLogs.Any(l => ToStr(l["event_type"]) == "hardware") || hwSenders.Count > 0;

                var curDev = useSnap ? ToStr(u["assigned_dev"]).Trim() : FirstNonEmpty(logDev, devSenders.LastOrDefault());
                bool isDevPend = useSnap ? ToInt(u["escalated_to_dev"]) == 1 : logDevEsc;
                var (devEntries, devName) = BuildRoleHistoryEntries(userLogs, "escalated", "Developer completed", curDev, isDevPend, ToStr(u["escalation_note"]), useSnap, ToStr(u["dev_done_note"]), devSenders, devAssignNotes);

                var curHw = useSnap ? FirstNonEmpty(ToStr(u["assigned_hw"]), logHw, hwSenders.LastOrDefault()) : FirstNonEmpty(logHw, hwSenders.LastOrDefault());
                bool isHwPend = useSnap ? ToInt(u["escalated_to_hw"]) == 1 : logHwEsc;
                var (hwEntries, hwName) = BuildRoleHistoryEntries(userLogs, "hardware", "Field Service completed", curHw, isHwPend, ToStr(u["hw_note"]), useSnap, ToStr(u["hw_done_note"]), hwSenders, hwAssignNotes);

                var resolvedLog = userLogs.LastOrDefault(l => ToStr(l["event_type"]) == "status" && ToStr(l["details"]).StartsWith("Resolved: "));
                var resolvedText = resolvedLog is not null ? ToStr(resolvedLog["details"])["Resolved: ".Length..] : "";
                var problemSolved = useSnap
                    ? FirstNonEmpty(ToStr(u["history_note"]), ToStr(u["chat_status"]) == "resolved" ? resolvedText : "")
                    : resolvedText;

                bool wasAdmDone = (useSnap && !string.IsNullOrEmpty(ToStr(u["admin_done_note"]))) || userLogs.Any(l => ToStr(l["event_type"]) == "admin_done");
                var admStatus = (useSnap ? ToInt(u["escalated_to_admin"]) == 1 : logAdmReq) ? "requested" : (wasAdmDone ? "solved" : "");
                bool devDone = (useSnap && !string.IsNullOrEmpty(ToStr(u["dev_done_note"]))) || (!isDevPend && devEntries.Any(d => d["done"] is true));
                bool hwDone = (useSnap && !string.IsNullOrEmpty(ToStr(u["hw_done_note"]))) || (!isHwPend && hwEntries.Any(h => h["done"] is true));
                var dayStatus = useSnap ? FirstNonEmpty(ToStr(u["chat_status"]), "open") : (resolvedLog is not null ? "resolved" : ((allSenders.Count > 0 || userLogs.Count > 0) ? "pending" : "open"));

                bool sameLastDay = hasRange ? InRange(u["last_seen"]) : ToLocalDayKey(u["last_seen"], tzOffsetMinutes) == dayKey;
                var queryVal = useSnap ? ToStr(u["customer_query"]) : (!string.IsNullOrEmpty(logQuery) ? logQuery : (sameLastDay ? ToStr(u["customer_query"]) : ""));

                rows.Add(new Dictionary<string, object?>
                {
                    ["user_id"] = uid,
                    ["name"] = ToStr(u["name"]),
                    ["shop_name"] = ToStr(u["shop_name"]),
                    ["phone"] = ToStr(u["phone"]),
                    ["email"] = ToStr(u["email"]),
                    ["first_message_at"] = rangeMsgs[0]["created_at"],
                    ["last_message_at"] = rangeMsgs[^1]["created_at"],
                    ["message_count"] = rangeMsgs.Count,
                    ["query"] = queryVal,
                    ["support_member"] = supMember,
                    ["connected_to_dev"] = connDev,
                    ["developer_name"] = devName,
                    ["developer_entries"] = devEntries,
                    ["dev_done"] = devDone,
                    ["dev_done_note"] = useSnap ? ToStr(u["dev_done_note"]) : "",
                    ["connected_to_hw"] = connHw,
                    ["hardware_tech"] = hwName,
                    ["hardware_entries"] = hwEntries,
                    ["hw_done"] = hwDone,
                    ["hw_done_note"] = useSnap ? ToStr(u["hw_done_note"]) : "",
                    ["admin_status"] = admStatus,
                    ["admin_done_note"] = useSnap ? ToStr(u["admin_done_note"]) : "",
                    ["chat_status"] = dayStatus,
                    ["problem_solved"] = problemSolved,
                });
            }
        }
        rows.Sort((a, b) => ParseDbTimestampMs(b["last_message_at"]).CompareTo(ParseDbTimestampMs(a["last_message_at"])));
        return rows;
    }

    private static string FirstNonEmpty(params string?[] vals) =>
        vals.FirstOrDefault(v => !string.IsNullOrWhiteSpace(v)) ?? "";

    public async Task<Dictionary<string, object?>> GetOrCreateVapidKeysAsync(Func<(string PublicKey, string PrivateKey)> generateFn)
    {
        await EnsureInitializedAsync();
        var row = await QueryOneAsync("SELECT value FROM dbo.app_settings WHERE [key] = 'vapid_keys'");
        if (row is not null && !string.IsNullOrEmpty(ToStr(row["value"])))
        {
            try { return JsonSerializer.Deserialize<Dictionary<string, object?>>(ToStr(row["value"]))!; } catch { }
        }
        var (pub, priv) = generateFn();
        var obj = new Dictionary<string, object?> { ["publicKey"] = pub, ["privateKey"] = priv };
        await ExecuteAsync(
            @"MERGE dbo.app_settings AS t USING (SELECT 'vapid_keys' AS [key], ? AS value) AS s ON t.[key] = s.[key]
              WHEN MATCHED THEN UPDATE SET value = s.value
              WHEN NOT MATCHED THEN INSERT ([key], value) VALUES (s.[key], s.value);",
            JsonSerializer.Serialize(obj));
        return obj;
    }

    public async Task SavePushSubscriptionAsync(string role, long? userId, string endpoint, string subscriptionJson)
    {
        await EnsureInitializedAsync();
        if (string.IsNullOrWhiteSpace(endpoint)) return;
        await ExecuteAsync(
            @"MERGE dbo.push_subscriptions AS t USING (SELECT ? AS role, ? AS user_id, ? AS endpoint, ? AS subscription_json) AS s ON t.endpoint = s.endpoint
              WHEN MATCHED THEN UPDATE SET role = s.role, user_id = s.user_id, subscription_json = s.subscription_json
              WHEN NOT MATCHED THEN INSERT (role, user_id, endpoint, subscription_json) VALUES (s.role, s.user_id, s.endpoint, s.subscription_json);",
            role, userId, endpoint.Trim(), subscriptionJson);
    }

    public async Task<List<string>> GetPushSubscriptionsAsync(string role, long? userId = null)
    {
        await EnsureInitializedAsync();
        var rows = role == "admin"
            ? await QueryAllAsync("SELECT subscription_json FROM dbo.push_subscriptions WHERE role = 'admin'")
            : await QueryAllAsync("SELECT subscription_json FROM dbo.push_subscriptions WHERE role = 'user' AND user_id = ?", userId);
        return rows.Select(r => ToStr(r["subscription_json"])).Where(s => !string.IsNullOrEmpty(s)).ToList();
    }

    public async Task DeletePushSubscriptionByEndpointAsync(string endpoint)
    {
        await EnsureInitializedAsync();
        await ExecuteAsync("DELETE FROM dbo.push_subscriptions WHERE endpoint = ?", endpoint);
    }

    public async Task<Dictionary<string, object?>> CreateTeamNotificationAsync(string title, string message, string senderName = "", string senderRole = "", string fileUrl = "", string fileName = "", string fileMime = "")
    {
        await EnsureInitializedAsync();
        return (await QueryOneAsync(
            @"INSERT INTO dbo.team_notifications (title, message, sender_name, sender_role, file_url, file_name, file_mime)
              OUTPUT INSERTED.*
              VALUES (?, ?, ?, ?, ?, ?, ?)",
            title, message, senderName, senderRole, fileUrl, fileName, fileMime))!;
    }

    public async Task<List<Dictionary<string, object?>>> GetTeamNotificationsAsync()
    {
        await EnsureInitializedAsync();
        return await QueryAllAsync("SELECT TOP 100 * FROM dbo.team_notifications ORDER BY id DESC");
    }

    public async Task<(bool Ok, string Reason, Dictionary<string, object?>? Reminder)> CreateReminderAsync(long userId, string remindAt, string note, string createdBy = "Support Team", string role = "support", string ownerKey = "")
    {
        await EnsureInitializedAsync();
        var existing = await GetUserByIdAsync(userId);
        if (existing is null) return (false, "Customer not found", null);
        if (string.IsNullOrWhiteSpace(remindAt)) return (false, "Reminder date/time is required", null);
        var (_, id) = await ExecuteAsync(
            @"INSERT INTO dbo.reminders (user_id, customer_name, shop_name, phone, created_by, owner_key, role, remind_at, note, status)
              OUTPUT INSERTED.id
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')",
            userId, ToStr(existing["name"], "Customer"), ToStr(existing["shop_name"]), ToStr(existing["phone"]),
            createdBy.Trim(), ownerKey.Trim(), role.Trim(), remindAt.Trim(), note.Trim());
        var reminder = await QueryOneAsync("SELECT * FROM dbo.reminders WHERE id = ?", id);
        await LogActivityAsync(userId, ToStr(existing["name"]), ToStr(existing["shop_name"]), "status", createdBy.Trim(),
            $"Reminder set{(string.IsNullOrWhiteSpace(note) ? "" : $": {note.Trim()}")}");
        return (true, "", reminder);
    }

    public async Task<List<Dictionary<string, object?>>> GetRemindersAsync(string ownerKey = "")
    {
        await EnsureInitializedAsync();
        return await QueryAllAsync("SELECT TOP 200 * FROM dbo.reminders WHERE owner_key = ? ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, remind_at ASC, id DESC", ownerKey.Trim());
    }

    public async Task MarkReminderDoneAsync(long id, string ownerKey = "")
    {
        await EnsureInitializedAsync();
        await ExecuteAsync("UPDATE dbo.reminders SET status = 'done' WHERE id = ? AND owner_key = ?", id, ownerKey.Trim());
    }

    public async Task DeleteReminderAsync(long id, string ownerKey = "")
    {
        await EnsureInitializedAsync();
        await ExecuteAsync("DELETE FROM dbo.reminders WHERE id = ? AND owner_key = ?", id, ownerKey.Trim());
    }

    public async Task<(bool Ok, string Reason, Dictionary<string, object?>? Feedback)> SaveFeedbackAsync(long userId, int rating, string quickTags = "", string comment = "")
    {
        await EnsureInitializedAsync();
        var existing = await GetUserByIdAsync(userId);
        if (existing is null) return (false, "Customer not found", null);
        int stars = Math.Clamp(rating, 1, 5);
        var (_, id) = await ExecuteAsync(
            @"INSERT INTO dbo.feedbacks (user_id, customer_name, shop_name, support_member, developer_name, hardware_tech, rating, quick_tags, comment)
              OUTPUT INSERTED.id
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            userId, ToStr(existing["name"], "Customer"), ToStr(existing["shop_name"]),
            string.IsNullOrWhiteSpace(ToStr(existing["assigned_to"])) ? "Unassigned" : ToStr(existing["assigned_to"]),
            ToStr(existing["assigned_dev"]), ToStr(existing["assigned_hw"]), stars, quickTags.Trim(), comment.Trim());
        var feedback = await QueryOneAsync("SELECT * FROM dbo.feedbacks WHERE id = ?", id);
        await LogActivityAsync(userId, ToStr(existing["name"]), ToStr(existing["shop_name"]), "status", ToStr(existing["name"], "Customer"),
            $"Feedback: {stars}/5 Stars{(string.IsNullOrWhiteSpace(quickTags) ? "" : $" ({quickTags.Trim()})")}{(string.IsNullOrWhiteSpace(comment) ? "" : $" — {comment.Trim()}")}");
        return (true, "", feedback);
    }

    public async Task<Dictionary<string, object?>> GetDashboardStatsAsync(string period = "overall")
    {
        await EnsureInitializedAsync();
        var cleanPeriod = period is "today" or "weekly" or "monthly" ? period : "overall";
        var todayKey = ToLocalDayKey(DateTimeOffset.UtcNow, 330);
        long cutoffMs = cleanPeriod switch
        {
            "today" => DateTimeOffset.Parse($"{todayKey}T00:00:00+05:30").ToUnixTimeMilliseconds(),
            "weekly" => DateTimeOffset.UtcNow.AddDays(-7).ToUnixTimeMilliseconds(),
            "monthly" => DateTimeOffset.UtcNow.AddDays(-30).ToUnixTimeMilliseconds(),
            _ => 0
        };
        bool InRange(object? iso) => cutoffMs == 0 || ParseDbTimestampMs(iso) >= cutoffMs;

        var users = await QueryAllAsync("SELECT id, assigned_to, assigned_dev, assigned_hw, chat_status, dev_done_note, hw_done_note, admin_done_note, last_seen FROM dbo.users");
        var logs = await QueryAllAsync("SELECT user_id, event_type, actor_name, details, created_at FROM dbo.activity_logs WHERE event_type IN ('status','escalated','hardware','admin_done')");
        var allFeedbacks = await QueryAllAsync("SELECT TOP 200 * FROM dbo.feedbacks ORDER BY id DESC");
        var teamRows = await QueryAllAsync("SELECT name FROM dbo.team_members ORDER BY name ASC");
        var devRows = await QueryAllAsync("SELECT name FROM dbo.developer_members ORDER BY name ASC");
        var hwRows = await QueryAllAsync("SELECT name FROM dbo.hardware_members ORDER BY name ASC");

        var feedbacks = allFeedbacks.Where(f => InRange(f["created_at"])).ToList();
        var supMap = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        var devMap = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        var hwMap = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        foreach (var r in teamRows) if (!string.IsNullOrEmpty(ToStr(r["name"]))) supMap[ToStr(r["name"])] = 0;
        foreach (var r in devRows) if (!string.IsNullOrEmpty(ToStr(r["name"]))) devMap[ToStr(r["name"])] = 0;
        foreach (var r in hwRows) if (!string.IsNullOrEmpty(ToStr(r["name"]))) hwMap[ToStr(r["name"])] = 0;
        int adminCount = 0;

        foreach (var u in users)
        {
            var uid = ToLong(u["id"]);
            var uLogs = logs.Where(l => ToLong(l["user_id"]) == uid).ToList();
            if (cleanPeriod != "overall" && !InRange(u["last_seen"]) && !uLogs.Any(l => InRange(l["created_at"]))) continue;
            if (ToStr(u["chat_status"]) == "resolved")
            {
                var sup = string.IsNullOrWhiteSpace(ToStr(u["assigned_to"])) ? "Unassigned" : ToStr(u["assigned_to"]).Trim();
                supMap[sup] = supMap.GetValueOrDefault(sup) + 1;
            }
            var solvedDevs = uLogs.Where(l => ToStr(l["event_type"]) == "escalated" && ToStr(l["details"]).Contains("Developer completed") && InRange(l["created_at"]))
                .Select(l => ToStr(l["actor_name"]).Trim()).Where(a => !string.IsNullOrEmpty(a) && a != "Developer").ToHashSet(StringComparer.OrdinalIgnoreCase);
            if (solvedDevs.Count > 0) foreach (var d in solvedDevs) devMap[d] = devMap.GetValueOrDefault(d) + 1;
            else if (!string.IsNullOrEmpty(ToStr(u["dev_done_note"])) && !string.IsNullOrEmpty(ToStr(u["assigned_dev"])))
                devMap[ToStr(u["assigned_dev"])] = devMap.GetValueOrDefault(ToStr(u["assigned_dev"])) + 1;

            var solvedHw = uLogs.Where(l => ToStr(l["event_type"]) == "hardware" && ToStr(l["details"]).Contains("Field Service completed") && InRange(l["created_at"]))
                .Select(l => ToStr(l["actor_name"]).Trim()).Where(a => !string.IsNullOrEmpty(a) && a != "Field Service" && a != "Hardware Team").ToHashSet(StringComparer.OrdinalIgnoreCase);
            if (solvedHw.Count > 0) foreach (var h in solvedHw) hwMap[h] = hwMap.GetValueOrDefault(h) + 1;
            else if (!string.IsNullOrEmpty(ToStr(u["hw_done_note"])) && !string.IsNullOrEmpty(ToStr(u["assigned_hw"])))
                hwMap[ToStr(u["assigned_hw"])] = hwMap.GetValueOrDefault(ToStr(u["assigned_hw"])) + 1;

            if (!string.IsNullOrEmpty(ToStr(u["admin_done_note"])) || uLogs.Any(l => ToStr(l["event_type"]) == "admin_done" && InRange(l["created_at"])))
                adminCount++;
        }

        static List<object> ToSorted(Dictionary<string, int> m) =>
            m.OrderByDescending(kv => kv.Value).Select(kv => (object)new { name = kv.Key, count = kv.Value }).ToList();

        double avgRating = feedbacks.Count > 0 ? Math.Round(feedbacks.Average(f => ToInt(f["rating"])), 1) : 0;
        var supRatings = new Dictionary<string, (int Sum, int Count, int Five)>(StringComparer.OrdinalIgnoreCase);
        foreach (var r in teamRows) if (!string.IsNullOrEmpty(ToStr(r["name"]))) supRatings[ToStr(r["name"])] = (0, 0, 0);
        foreach (var f in feedbacks)
        {
            var sup = string.IsNullOrWhiteSpace(ToStr(f["support_member"])) ? "Unassigned" : ToStr(f["support_member"]).Trim();
            var cur = supRatings.GetValueOrDefault(sup);
            int r = ToInt(f["rating"]);
            supRatings[sup] = (cur.Sum + r, cur.Count + 1, cur.Five + (r == 5 ? 1 : 0));
        }

        return new Dictionary<string, object?>
        {
            ["period"] = cleanPeriod,
            ["solvedCounts"] = new Dictionary<string, object?>
            {
                ["support"] = ToSorted(supMap),
                ["developer"] = ToSorted(devMap),
                ["hardware"] = ToSorted(hwMap),
                ["admin"] = adminCount,
            },
            ["feedbackSummary"] = new Dictionary<string, object?>
            {
                ["totalCount"] = feedbacks.Count,
                ["avgRating"] = avgRating,
                ["supportRatings"] = supRatings.Select(kv => new
                {
                    name = kv.Key,
                    count = kv.Value.Count,
                    avgRating = kv.Value.Count > 0 ? Math.Round((double)kv.Value.Sum / kv.Value.Count, 1) : 0,
                    fiveStars = kv.Value.Five
                }).OrderByDescending(x => x.avgRating).ThenByDescending(x => x.count).ToList(),
                ["recent"] = feedbacks.Take(10).ToList(),
            },
        };
    }

    public async Task SaveUploadedFileAsync(string filename, string mime, string dataBase64)
    {
        await EnsureInitializedAsync();
        var cleanName = Path.GetFileName(filename);
        if (string.IsNullOrEmpty(cleanName) || string.IsNullOrEmpty(dataBase64)) return;
        await ExecuteAsync(
            @"MERGE dbo.uploaded_files AS t USING (SELECT ? AS filename, ? AS mime, ? AS data_base64) AS s ON t.filename = s.filename
              WHEN MATCHED THEN UPDATE SET mime = s.mime, data_base64 = s.data_base64
              WHEN NOT MATCHED THEN INSERT (filename, mime, data_base64) VALUES (s.filename, s.mime, s.data_base64);",
            cleanName, string.IsNullOrWhiteSpace(mime) ? "application/octet-stream" : mime, dataBase64);
    }

    public async Task<Dictionary<string, object?>?> GetUploadedFileAsync(string filename)
    {
        await EnsureInitializedAsync();
        var cleanName = Path.GetFileName(filename);
        if (string.IsNullOrEmpty(cleanName)) return null;
        return await QueryOneAsync("SELECT filename, mime, data_base64 FROM dbo.uploaded_files WHERE filename = ?", cleanName);
    }

    public async Task DeleteUploadedFileAsync(string filename)
    {
        await EnsureInitializedAsync();
        var cleanName = Path.GetFileName(filename);
        if (!string.IsNullOrEmpty(cleanName))
            await ExecuteAsync("DELETE FROM dbo.uploaded_files WHERE filename = ?", cleanName);
    }

    public async Task<(Dictionary<string, object?> User, Dictionary<string, object?> Message)> CreateExternalCallAsync(
        string customerName,
        string phone,
        string shopName,
        string location,
        string query,
        string assignedTo,
        string assignedDev,
        string assignedHw,
        bool sendToAdmin,
        string actorName)
    {
        await EnsureInitializedAsync();
        var cleanPhone = phone.Trim();
        var cleanShop = shopName.Trim();
        var cleanLoc = location.Trim();
        var cleanQuery = query.Trim();
        var cleanName = string.IsNullOrWhiteSpace(customerName) ? cleanShop : customerName.Trim();
        var digits = new string(cleanPhone.Where(char.IsDigit).ToArray());
        if (string.IsNullOrEmpty(digits)) digits = "call";
        var syntheticEmail = $"call-{digits}-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}@phone.local";

        var cleanSupport = assignedTo.Trim();
        var cleanDev = assignedDev.Trim();
        var cleanHw = assignedHw.Trim();
        var devFlag = !string.IsNullOrEmpty(cleanDev) ? 1 : 0;
        var hwFlag = !string.IsNullOrEmpty(cleanHw) ? 1 : 0;
        var adminFlag = sendToAdmin ? 1 : 0;
        var noteText = !string.IsNullOrEmpty(cleanQuery) ? cleanQuery : $"External call from {cleanShop} ({cleanLoc})";

        var (_, userIdNullable) = await ExecuteAsync(
            $@"INSERT INTO dbo.users (
                email, name, phone, shop_name, location, assigned_to, chat_status, customer_query,
                escalated_to_dev, assigned_dev, escalation_note, escalated_by,
                escalated_to_hw, assigned_hw, hw_note, hw_escalated_by,
                escalated_to_admin, admin_note, admin_escalated_by,
                last_seen
              )
              OUTPUT INSERTED.id
              VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, {NowUtc})",
            syntheticEmail, cleanName, cleanPhone, cleanShop, cleanLoc, cleanSupport, cleanQuery,
            devFlag, cleanDev, devFlag == 1 ? noteText : "", devFlag == 1 ? actorName : "",
            hwFlag, cleanHw, hwFlag == 1 ? noteText : "", hwFlag == 1 ? actorName : "",
            adminFlag, adminFlag == 1 ? noteText : "", adminFlag == 1 ? actorName : "");

        var userId = userIdNullable ?? 0;

        var lines = new List<string>
        {
            $"📞 External Call Logged by {actorName}",
            $"Shop: {cleanShop}",
            $"Phone: {cleanPhone}",
            $"Location: {cleanLoc}",
        };
        if (!string.IsNullOrEmpty(cleanQuery))
            lines.Add($"Query: {cleanQuery}");

        var msg = await AddMessageAsync(
            userId, "user", string.Join("\n", lines), "delivered",
            "text", "", "", "", "", null, "", "");

        await LogActivityAsync(userId, cleanName, cleanShop, "new_chat", actorName,
            $"External Call logged ({cleanPhone} • {cleanLoc})");

        if (!string.IsNullOrEmpty(cleanQuery))
        {
            await LogActivityAsync(userId, cleanName, cleanShop, "query_updated", actorName,
                $"Query: {cleanQuery}");
        }
        if (devFlag == 1)
        {
            await LogActivityAsync(userId, cleanName, cleanShop, "escalated", actorName,
                $"Escalated to {cleanDev}: {noteText}");
        }
        if (hwFlag == 1)
        {
            await LogActivityAsync(userId, cleanName, cleanShop, "hardware", actorName,
                $"Field Service ({cleanHw}): {noteText}");
        }
        if (adminFlag == 1)
        {
            await LogActivityAsync(userId, cleanName, cleanShop, "admin_request", actorName,
                $"Requested Master Admin: {noteText}");
        }

        var user = (await GetUserByIdAsync(userId))!;
        return (user, msg);
    }

    private const string SchemaSql = @"
        IF OBJECT_ID('dbo.users', 'U') IS NULL
        CREATE TABLE dbo.users (
          id INT IDENTITY(1,1) PRIMARY KEY, email NVARCHAR(255) NOT NULL UNIQUE, name NVARCHAR(255) NOT NULL,
          phone NVARCHAR(64) NOT NULL DEFAULT '', shop_name NVARCHAR(255) NOT NULL DEFAULT '',
          assigned_to NVARCHAR(255) NOT NULL DEFAULT '', avatar_url NVARCHAR(MAX) NOT NULL DEFAULT '',
          location NVARCHAR(500) NOT NULL DEFAULT '', chat_status NVARCHAR(32) NOT NULL DEFAULT 'open',
          escalated_to_dev INT NOT NULL DEFAULT 0, escalation_note NVARCHAR(MAX) NOT NULL DEFAULT '',
          assigned_dev NVARCHAR(255) NOT NULL DEFAULT '', escalated_by NVARCHAR(255) NOT NULL DEFAULT '',
          escalated_to_hw INT NOT NULL DEFAULT 0, hw_note NVARCHAR(MAX) NOT NULL DEFAULT '',
          assigned_hw NVARCHAR(255) NOT NULL DEFAULT '', hw_escalated_by NVARCHAR(255) NOT NULL DEFAULT '',
          customer_query NVARCHAR(MAX) NOT NULL DEFAULT '', dev_done_note NVARCHAR(MAX) NOT NULL DEFAULT '',
          hw_done_note NVARCHAR(MAX) NOT NULL DEFAULT '', escalated_to_admin INT NOT NULL DEFAULT 0,
          admin_note NVARCHAR(MAX) NOT NULL DEFAULT '', admin_escalated_by NVARCHAR(255) NOT NULL DEFAULT '',
          admin_done_note NVARCHAR(MAX) NOT NULL DEFAULT '', history_note NVARCHAR(MAX) NOT NULL DEFAULT '',
          created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120),
          last_seen NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
        );
        IF OBJECT_ID('dbo.otp_codes', 'U') IS NULL
        CREATE TABLE dbo.otp_codes (
          email NVARCHAR(255) PRIMARY KEY, name NVARCHAR(255) NOT NULL, phone NVARCHAR(64) NOT NULL DEFAULT '',
          shop_name NVARCHAR(255) NOT NULL DEFAULT '', location NVARCHAR(500) NOT NULL DEFAULT '',
          code NVARCHAR(32) NOT NULL, expires_at BIGINT NOT NULL
        );
        IF OBJECT_ID('dbo.messages', 'U') IS NULL
        CREATE TABLE dbo.messages (
          id INT IDENTITY(1,1) PRIMARY KEY, user_id INT NOT NULL REFERENCES dbo.users(id) ON DELETE CASCADE,
          sender_role NVARCHAR(32) NOT NULL, sender_name NVARCHAR(255) NOT NULL DEFAULT '',
          body NVARCHAR(MAX) NOT NULL DEFAULT '', status NVARCHAR(32) NOT NULL DEFAULT 'sent',
          msg_type NVARCHAR(32) NOT NULL DEFAULT 'text', file_url NVARCHAR(MAX) NOT NULL DEFAULT '',
          file_name NVARCHAR(500) NOT NULL DEFAULT '', file_mime NVARCHAR(255) NOT NULL DEFAULT '',
          reply_to_id INT NULL, reply_to_sender NVARCHAR(255) NOT NULL DEFAULT '',
          reply_to_body NVARCHAR(500) NOT NULL DEFAULT '', deleted_for_everyone INT NOT NULL DEFAULT 0,
          created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
        );
        IF OBJECT_ID('dbo.admin_profile', 'U') IS NULL
        CREATE TABLE dbo.admin_profile (
          id INT PRIMARY KEY CHECK (id = 1), email NVARCHAR(255) NOT NULL UNIQUE,
          name NVARCHAR(255) NOT NULL, password NVARCHAR(255) NOT NULL, avatar_url NVARCHAR(MAX) NOT NULL DEFAULT ''
        );
        IF OBJECT_ID('dbo.team_members', 'U') IS NULL
        CREATE TABLE dbo.team_members (id INT IDENTITY(1,1) PRIMARY KEY, name NVARCHAR(255) NOT NULL UNIQUE, email NVARCHAR(255) NOT NULL DEFAULT '', password NVARCHAR(255) NOT NULL DEFAULT '');
        IF OBJECT_ID('dbo.developer_members', 'U') IS NULL
        CREATE TABLE dbo.developer_members (id INT IDENTITY(1,1) PRIMARY KEY, name NVARCHAR(255) NOT NULL UNIQUE, email NVARCHAR(255) NOT NULL DEFAULT '', password NVARCHAR(255) NOT NULL DEFAULT '');
        IF OBJECT_ID('dbo.hardware_members', 'U') IS NULL
        CREATE TABLE dbo.hardware_members (id INT IDENTITY(1,1) PRIMARY KEY, name NVARCHAR(255) NOT NULL UNIQUE, email NVARCHAR(255) NOT NULL DEFAULT '', password NVARCHAR(255) NOT NULL DEFAULT '');
        IF OBJECT_ID('dbo.activity_logs', 'U') IS NULL
        CREATE TABLE dbo.activity_logs (
          id INT IDENTITY(1,1) PRIMARY KEY, user_id INT NOT NULL REFERENCES dbo.users(id) ON DELETE CASCADE,
          customer_name NVARCHAR(255) NOT NULL DEFAULT '', shop_name NVARCHAR(255) NOT NULL DEFAULT '',
          event_type NVARCHAR(64) NOT NULL, actor_name NVARCHAR(255) NOT NULL DEFAULT '',
          details NVARCHAR(MAX) NOT NULL DEFAULT '', created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
        );
        IF OBJECT_ID('dbo.app_settings', 'U') IS NULL
        CREATE TABLE dbo.app_settings ([key] NVARCHAR(255) PRIMARY KEY, value NVARCHAR(MAX) NOT NULL);
        IF OBJECT_ID('dbo.push_subscriptions', 'U') IS NULL
        CREATE TABLE dbo.push_subscriptions (
          id INT IDENTITY(1,1) PRIMARY KEY, role NVARCHAR(32) NOT NULL, user_id INT NULL,
          endpoint NVARCHAR(450) NOT NULL UNIQUE, subscription_json NVARCHAR(MAX) NOT NULL,
          created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
        );
        IF OBJECT_ID('dbo.reminders', 'U') IS NULL
        CREATE TABLE dbo.reminders (
          id INT IDENTITY(1,1) PRIMARY KEY, user_id INT NOT NULL REFERENCES dbo.users(id) ON DELETE CASCADE,
          customer_name NVARCHAR(255) NOT NULL DEFAULT '', shop_name NVARCHAR(255) NOT NULL DEFAULT '',
          phone NVARCHAR(64) NOT NULL DEFAULT '', created_by NVARCHAR(255) NOT NULL DEFAULT '',
          owner_key NVARCHAR(255) NOT NULL DEFAULT '', role NVARCHAR(32) NOT NULL DEFAULT 'support',
          remind_at NVARCHAR(64) NOT NULL, note NVARCHAR(MAX) NOT NULL DEFAULT '',
          status NVARCHAR(32) NOT NULL DEFAULT 'pending', created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
        );
        IF OBJECT_ID('dbo.team_notifications', 'U') IS NULL
        CREATE TABLE dbo.team_notifications (
          id INT IDENTITY(1,1) PRIMARY KEY, title NVARCHAR(255) NOT NULL, message NVARCHAR(MAX) NOT NULL,
          sender_name NVARCHAR(255) NOT NULL DEFAULT '', sender_role NVARCHAR(32) NOT NULL DEFAULT '',
          file_url NVARCHAR(MAX) NOT NULL DEFAULT '', file_name NVARCHAR(500) NOT NULL DEFAULT '',
          file_mime NVARCHAR(255) NOT NULL DEFAULT '', created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
        );
        IF OBJECT_ID('dbo.uploaded_files', 'U') IS NULL
        CREATE TABLE dbo.uploaded_files (
          filename NVARCHAR(255) PRIMARY KEY, mime NVARCHAR(255) NOT NULL DEFAULT 'application/octet-stream',
          data_base64 NVARCHAR(MAX) NOT NULL, created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
        );
        IF OBJECT_ID('dbo.feedbacks', 'U') IS NULL
        CREATE TABLE dbo.feedbacks (
          id INT IDENTITY(1,1) PRIMARY KEY, user_id INT NOT NULL REFERENCES dbo.users(id) ON DELETE CASCADE,
          customer_name NVARCHAR(255) NOT NULL DEFAULT '', shop_name NVARCHAR(255) NOT NULL DEFAULT '',
          support_member NVARCHAR(255) NOT NULL DEFAULT '', developer_name NVARCHAR(255) NOT NULL DEFAULT '',
          hardware_tech NVARCHAR(255) NOT NULL DEFAULT '', rating INT NOT NULL,
          quick_tags NVARCHAR(500) NOT NULL DEFAULT '', comment NVARCHAR(MAX) NOT NULL DEFAULT '',
          created_at NVARCHAR(32) NOT NULL DEFAULT CONVERT(NVARCHAR(19), GETUTCDATE(), 120)
        );
        IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_messages_user_id' AND object_id = OBJECT_ID('dbo.messages'))
          CREATE INDEX idx_messages_user_id ON dbo.messages(user_id, id);
        IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'idx_activity_user_id' AND object_id = OBJECT_ID('dbo.activity_logs'))
          CREATE INDEX idx_activity_user_id ON dbo.activity_logs(user_id, id);
    ";
}
