using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using DikshiSupport.Net.Data;
using DikshiSupport.Net.Hubs;
using DikshiSupport.Net.Services;
using Microsoft.AspNetCore.SignalR;

namespace DikshiSupport.Net.Endpoints;

public static class ApiEndpoints
{
    private const string DefaultSheetWebhook =
        "https://script.google.com/macros/s/AKfycbyR3FAbw4eTeayYwGd3Ad9_aKwbfzF8ILJhCbpcLjzVna_Iivymcxc7GQMXH-gruomf/exec";

    private static readonly Regex EmailRegex = new(@"^[^\s@]+@[^\s@]+\.[^\s@]+$", RegexOptions.Compiled);

    public static void MapApiEndpoints(this WebApplication app)
    {
        // --- Page Routes ---
        app.MapGet("/", () => Results.Redirect("/chat"));
        app.MapGet("/chat", (IWebHostEnvironment env) => Results.File(Path.Combine(env.WebRootPath, "chat.html"), "text/html"));
        app.MapGet("/manage-support", (IWebHostEnvironment env) => Results.File(Path.Combine(env.WebRootPath, "admin.html"), "text/html"));
        app.MapGet("/manage-support/admin", (IWebHostEnvironment env) => Results.File(Path.Combine(env.WebRootPath, "admin.html"), "text/html"));
        app.MapGet("/manage-support/support", (IWebHostEnvironment env) => Results.File(Path.Combine(env.WebRootPath, "admin.html"), "text/html"));
        app.MapGet("/manage-support/developer", (IWebHostEnvironment env) => Results.File(Path.Combine(env.WebRootPath, "developer.html"), "text/html"));
        app.MapGet("/manage-support/hardware", (IWebHostEnvironment env) => Results.File(Path.Combine(env.WebRootPath, "hardware.html"), "text/html"));
        app.MapGet("/admin", (IWebHostEnvironment env) => Results.File(Path.Combine(env.WebRootPath, "admin.html"), "text/html"));
        app.MapGet("/support", (IWebHostEnvironment env) => Results.File(Path.Combine(env.WebRootPath, "admin.html"), "text/html"));
        app.MapGet("/developer", (IWebHostEnvironment env) => Results.File(Path.Combine(env.WebRootPath, "developer.html"), "text/html"));
        app.MapGet("/hardware", (IWebHostEnvironment env) => Results.File(Path.Combine(env.WebRootPath, "hardware.html"), "text/html"));
        app.MapGet("/history", (IWebHostEnvironment env) => Results.File(Path.Combine(env.WebRootPath, "history.html"), "text/html"));

        // --- Health ---
        app.MapGet("/health", (AppConfig config, MailerService mailer) => Results.Ok(new
        {
            ok = true,
            database = "mssql",
            backend = "dotnet10",
            smtpConfigured = mailer.IsSmtpConfigured,
            instantLogin = config.InstantEmailLogin,
        }));

        // --- Uploaded File Serving ---
        app.MapGet("/uploads/{filename}", async (string filename, ChatDb db, IWebHostEnvironment env) =>
        {
            var safeName = Path.GetFileName(filename);
            var diskPath = Path.Combine(env.ContentRootPath, "uploads", safeName);
            if (File.Exists(diskPath))
            {
                var fileMeta = await db.GetUploadedFileAsync(safeName);
                var mime = fileMeta != null ? ChatDb.ToStr(fileMeta.GetValueOrDefault("mime"), "application/octet-stream") : "application/octet-stream";
                return Results.File(diskPath, mime);
            }

            var dbFile = await db.GetUploadedFileAsync(safeName);
            if (dbFile == null)
                return Results.NotFound("File no longer available on server. Please ask sender to re-upload.");

            var b64 = ChatDb.ToStr(dbFile.GetValueOrDefault("data_base64"));
            var dbMime = ChatDb.ToStr(dbFile.GetValueOrDefault("mime"), "application/octet-stream");
            var bytes = Convert.FromBase64String(b64);
            return Results.File(bytes, dbMime);
        });

        // --- Web Push ---
        app.MapGet("/api/push/vapid-public-key", async (PushService push) =>
            Results.Ok(new { publicKey = await push.GetPublicKeyAsync() }));

        app.MapPost("/api/push/subscribe", async (HttpContext ctx, ChatDb db) =>
        {
            var auth = GetAuth(ctx);
            if (auth == null) return Results.Unauthorized();
            var body = await ReadJsonBodyAsync(ctx);
            if (body == null || !body.Value.TryGetProperty("subscription", out var subEl) ||
                !subEl.TryGetProperty("endpoint", out var ep) || string.IsNullOrEmpty(ep.GetString()))
            {
                return Results.BadRequest(new { error = "Valid push subscription is required" });
            }
            await db.SavePushSubscriptionAsync(auth.Role, auth.UserId, ep.GetString()!, subEl.GetRawText());
            return Results.Ok(new { ok = true });
        });

        // --- File / Photo / Audio Upload ---
        app.MapPost("/api/upload", async (HttpContext ctx, ChatDb db, IWebHostEnvironment env) =>
        {
            var auth = GetAuth(ctx);
            if (auth == null) return Results.Unauthorized();

            if (!ctx.Request.HasFormContentType)
                return Results.BadRequest(new { error = "Multipart form data required" });

            var form = await ctx.Request.ReadFormAsync();
            var file = form.Files.GetFile("file") ?? form.Files.FirstOrDefault();
            if (file == null || file.Length == 0)
                return Results.BadRequest(new { error = "No file uploaded" });

            var mime = string.IsNullOrWhiteSpace(file.ContentType) ? "application/octet-stream" : file.ContentType;
            var msgType = mime.StartsWith("image/", StringComparison.OrdinalIgnoreCase) ? "image"
                : mime.StartsWith("audio/", StringComparison.OrdinalIgnoreCase) ? "audio"
                : "file";

            var ext = Path.GetExtension(file.FileName);
            var uniqueName = $"{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}-{Guid.NewGuid().ToString("N")[..8]}{ext}";
            using var ms = new MemoryStream();
            await file.CopyToAsync(ms);
            var bytes = ms.ToArray();
            var b64 = Convert.ToBase64String(bytes);

            var preserve = ctx.Request.Query["preserve"] == "1";
            string fileUrl;
            if (msgType == "image" && !preserve)
            {
                fileUrl = $"data:{mime};base64,{b64}";
            }
            else
            {
                var uploadsDir = Path.Combine(env.ContentRootPath, "uploads");
                Directory.CreateDirectory(uploadsDir);
                await File.WriteAllBytesAsync(Path.Combine(uploadsDir, uniqueName), bytes);
                await db.SaveUploadedFileAsync(uniqueName, mime, b64);
                fileUrl = $"/uploads/{uniqueName}";
            }

            return Results.Ok(new
            {
                ok = true,
                msg_type = msgType,
                file_url = fileUrl,
                file_name = string.IsNullOrWhiteSpace(file.FileName) ? uniqueName : file.FileName,
                file_mime = mime,
            });
        });

        // --- Auth API ---
        app.MapPost("/api/auth/request-otp", async (HttpContext ctx, ChatDb db, JwtService jwt, MailerService mailer, AppConfig config) =>
        {
            var body = await ReadJsonBodyAsync(ctx);
            var email = GetString(body, "email").Trim().ToLowerInvariant();
            var name = GetString(body, "name").Trim();
            var phone = GetString(body, "phone").Trim();
            var shopName = GetString(body, "shopName").Trim();
            var location = GetString(body, "location").Trim();

            if (string.IsNullOrEmpty(name)) return Results.BadRequest(new { error = "Please enter your name." });
            if (string.IsNullOrEmpty(shopName)) return Results.BadRequest(new { error = "Please enter your shop name." });
            if (string.IsNullOrEmpty(phone)) return Results.BadRequest(new { error = "Please enter your phone number." });
            if (!IsValidEmail(email)) return Results.BadRequest(new { error = "Please enter a valid email address." });

            if (config.InstantEmailLogin)
            {
                var user = await db.UpsertUserAsync(email, name, phone, shopName, location);
                await EnsureWelcomeMessageAsync(db, user);
                var userId = ToLong(user.GetValueOrDefault("id"));
                var token = jwt.SignUserToken(userId, email);
                return Results.Ok(new { ok = true, mode = "instant", token, user });
            }

            var code = RandomNumberGenerator.GetInt32(100000, 999999).ToString();
            await db.SaveOtpAsync(email, name, phone, shopName, code, 10 * 60 * 1000, location);
            var sentViaSmtp = await mailer.SendOtpEmailAsync(email, !string.IsNullOrEmpty(name) ? name : email.Split('@')[0], code);
            return Results.Ok(new { ok = true, mode = "otp", sentViaSmtp, demoCode = sentViaSmtp ? null : code });
        });

        app.MapPost("/api/auth/verify-otp", async (HttpContext ctx, ChatDb db, JwtService jwt) =>
        {
            var body = await ReadJsonBodyAsync(ctx);
            var email = GetString(body, "email").Trim().ToLowerInvariant();
            var code = GetString(body, "code").Trim();

            if (!IsValidEmail(email) || string.IsNullOrEmpty(code))
                return Results.BadRequest(new { error = "Email and 6-digit code are required." });

            var (ok, reason, user) = await db.VerifyOtpAsync(email, code);
            if (!ok || user == null)
                return Results.BadRequest(new { error = reason ?? "Invalid OTP" });

            await EnsureWelcomeMessageAsync(db, user);
            var userId = ToLong(user.GetValueOrDefault("id"));
            var token = jwt.SignUserToken(userId, email);
            return Results.Ok(new { ok = true, token, user });
        });

        app.MapPost("/api/auth/quick-resume", async (HttpContext ctx, ChatDb db, JwtService jwt) =>
        {
            var body = await ReadJsonBodyAsync(ctx);
            var email = GetString(body, "email").Trim().ToLowerInvariant();
            var phone = GetString(body, "phone").Trim();

            if (!IsValidEmail(email) || string.IsNullOrEmpty(phone))
                return Results.BadRequest(new { error = "Email and phone are required." });

            var user = await db.GetUserByEmailAsync(email);
            if (user == null || (user.GetValueOrDefault("phone")?.ToString()?.Trim() ?? "") != phone)
                return Results.NotFound(new { error = "Account not found. Please verify with OTP." });

            await EnsureWelcomeMessageAsync(db, user);
            var userId = ToLong(user.GetValueOrDefault("id"));
            var token = jwt.SignUserToken(userId, email);
            return Results.Ok(new { ok = true, mode = "instant", token, user });
        });

        app.MapPost("/api/auth/admin-login", async (HttpContext ctx, ChatDb db, JwtService jwt) =>
        {
            var body = await ReadJsonBodyAsync(ctx);
            var email = GetString(body, "email").Trim().ToLowerInvariant();
            var password = GetString(body, "password");
            var admin = await db.GetAdminProfileAsync();

            if (admin != null &&
                string.Equals(admin.GetValueOrDefault("email")?.ToString(), email, StringComparison.OrdinalIgnoreCase) &&
                admin.GetValueOrDefault("password")?.ToString() == password)
            {
                var adminEmail = admin.GetValueOrDefault("email")?.ToString() ?? email;
                var adminName = admin.GetValueOrDefault("name")?.ToString() ?? "Admin";
                var token = jwt.SignStaffToken("admin", adminEmail, adminName, null, isMasterAdmin: true, isMasterDev: false);
                return Results.Ok(new
                {
                    ok = true,
                    token,
                    admin = new
                    {
                        email = adminEmail,
                        name = adminName,
                        avatar_url = admin.GetValueOrDefault("avatar_url")?.ToString() ?? "",
                        role = "admin",
                        isMasterAdmin = true,
                    },
                });
            }
            return Results.Json(new { error = "Invalid admin email or password." }, statusCode: 401);
        });

        app.MapPost("/api/auth/support-login", async (HttpContext ctx, ChatDb db, JwtService jwt) =>
        {
            var body = await ReadJsonBodyAsync(ctx);
            var email = GetString(body, "email").Trim().ToLowerInvariant();
            var password = GetString(body, "password");
            var member = await db.AuthenticateTeamMemberAsync(email, password);
            if (member == null)
                return Results.Json(new { error = "Invalid support team email or password." }, statusCode: 401);

            var memberId = ToLong(member.GetValueOrDefault("id"));
            var memberEmail = member.GetValueOrDefault("email")?.ToString() ?? email;
            var memberName = member.GetValueOrDefault("name")?.ToString() ?? "";
            var token = jwt.SignStaffToken("support", memberEmail, memberName, memberId, isMasterAdmin: false, isMasterDev: false);
            return Results.Ok(new
            {
                ok = true,
                token,
                support = new { email = memberEmail, name = memberName, avatar_url = "", role = "support", isMasterAdmin = false },
            });
        });

        app.MapPost("/api/auth/developer-login", async (HttpContext ctx, ChatDb db, JwtService jwt) =>
        {
            var body = await ReadJsonBodyAsync(ctx);
            var email = GetString(body, "email").Trim().ToLowerInvariant();
            var password = GetString(body, "password");
            var dev = await db.AuthenticateDeveloperMemberAsync(email, password);
            if (dev == null)
                return Results.Json(new { error = "Invalid Tech Support email or password." }, statusCode: 401);

            var memberId = ToLong(dev.GetValueOrDefault("id"));
            var devEmail = dev.GetValueOrDefault("email")?.ToString() ?? email;
            var devName = dev.GetValueOrDefault("name")?.ToString() ?? "";
            var token = jwt.SignStaffToken("developer", devEmail, devName, memberId, isMasterAdmin: false, isMasterDev: false);
            return Results.Ok(new
            {
                ok = true,
                token,
                developer = new { email = devEmail, name = devName, role = "developer", isMasterDev = false },
            });
        });

        app.MapPost("/api/auth/hardware-login", async (HttpContext ctx, ChatDb db, JwtService jwt) =>
        {
            var body = await ReadJsonBodyAsync(ctx);
            var email = GetString(body, "email").Trim().ToLowerInvariant();
            var password = GetString(body, "password");
            var tech = await db.AuthenticateHardwareMemberAsync(email, password);
            if (tech == null)
                return Results.Json(new { error = "Invalid hardware & field technician email or password." }, statusCode: 401);

            var memberId = ToLong(tech.GetValueOrDefault("id"));
            var techEmail = tech.GetValueOrDefault("email")?.ToString() ?? email;
            var techName = tech.GetValueOrDefault("name")?.ToString() ?? "";
            var token = jwt.SignStaffToken("hardware", techEmail, techName, memberId, isMasterAdmin: false, isMasterDev: false);
            return Results.Ok(new
            {
                ok = true,
                token,
                hardware = new { email = techEmail, name = techName, role = "hardware" },
            });
        });

        app.MapGet("/api/auth/me", async (HttpContext ctx, ChatDb db, AppConfig config) =>
        {
            var auth = GetAuth(ctx);
            if (auth == null) return Results.Unauthorized();

            if (auth.Role == "support")
                return Results.Ok(new { role = "support", support = new { email = auth.Email, name = auth.Name, avatar_url = "", role = "support", isMasterAdmin = false } });
            if (auth.Role == "hardware")
                return Results.Ok(new { role = "hardware", hardware = new { email = auth.Email, name = auth.Name, role = "hardware" } });
            if (auth.Role == "developer")
                return Results.Ok(new { role = "developer", developer = new { email = auth.Email, name = !string.IsNullOrEmpty(auth.Name) ? auth.Name : config.DeveloperName, role = "developer", isMasterDev = auth.IsMasterDev } });
            if (auth.Role == "user" && auth.UserId.HasValue)
            {
                var user = await db.GetUserByIdAsync(auth.UserId.Value);
                if (user == null) return Results.NotFound(new { error = "User not found" });
                return Results.Ok(new { role = "user", user });
            }

            var adminProfile = await db.GetAdminProfileAsync();
            var isMaster = auth.IsMasterAdmin;
            return Results.Ok(new
            {
                role = "admin",
                admin = new
                {
                    email = isMaster && adminProfile != null ? ChatDb.ToStr(adminProfile.GetValueOrDefault("email"), auth.Email) : auth.Email,
                    name = isMaster && adminProfile != null ? ChatDb.ToStr(adminProfile.GetValueOrDefault("name"), auth.Name) : auth.Name,
                    avatar_url = isMaster && adminProfile != null ? ChatDb.ToStr(adminProfile.GetValueOrDefault("avatar_url")) : "",
                    role = "admin",
                    isMasterAdmin = isMaster,
                },
            });
        });

        // --- Profile Edit APIs ---
        app.MapPut("/api/profile", async (HttpContext ctx, ChatDb db, JwtService jwt, PresenceTracker presence, IHubContext<ChatHub> hub) =>
        {
            var auth = RequireRole(ctx, "user");
            if (auth == null || !auth.UserId.HasValue) return UnauthorizedOrForbidden(ctx);

            var body = await ReadJsonBodyAsync(ctx);
            var email = GetString(body, "email").Trim().ToLowerInvariant();
            if (!IsValidEmail(email))
                return Results.BadRequest(new { error = "Please enter a valid email address." });

            var user = await db.UpdateUserProfileAsync(
                auth.UserId.Value,
                GetStringOrNull(body, "name"),
                GetStringOrNull(body, "phone"),
                GetStringOrNull(body, "shopName"),
                GetStringOrNull(body, "avatarUrl"),
                GetStringOrNull(body, "location")
            );
            if (user == null)
                return Results.BadRequest(new { error = "Update failed" });

            var uid = ToLong(user.GetValueOrDefault("id"));
            var token = jwt.SignUserToken(uid, ChatDb.ToStr(user.GetValueOrDefault("email"), email));
            var payload = new Dictionary<string, object?>(user) { ["online"] = presence.IsUserOnline(uid) };
            await hub.Clients.Group("admins").SendAsync("Dispatch", "user:profile_updated", payload);
            return Results.Ok(new { ok = true, user, token });
        });

        app.MapPut("/api/admin/profile", async (HttpContext ctx, ChatDb db, JwtService jwt) =>
        {
            var auth = RequireRole(ctx, "admin");
            if (auth == null) return UnauthorizedOrForbidden(ctx);

            var body = await ReadJsonBodyAsync(ctx);
            var name = GetString(body, "name").Trim();
            var email = GetString(body, "email").Trim().ToLowerInvariant();
            var password = GetString(body, "password");
            var avatarUrl = GetStringOrNull(body, "avatarUrl");

            if (string.IsNullOrEmpty(name)) return Results.BadRequest(new { error = "Display name is required." });
            if (!IsValidEmail(email)) return Results.BadRequest(new { error = "Please enter a valid admin email address." });

            var admin = await db.UpdateAdminProfileAsync(name, avatarUrl, email, password);
            var adminEmail = admin != null ? ChatDb.ToStr(admin.GetValueOrDefault("email"), email) : email;
            var adminName = admin != null ? ChatDb.ToStr(admin.GetValueOrDefault("name"), name) : name;
            var token = jwt.SignStaffToken("admin", adminEmail, adminName, null, isMasterAdmin: true, isMasterDev: false);
            return Results.Ok(new { ok = true, admin, token });
        });

        // --- User Chat API ---
        app.MapGet("/api/messages", async (HttpContext ctx, ChatDb db, PresenceTracker presence, IHubContext<ChatHub> hub) =>
        {
            var auth = RequireRole(ctx, "user");
            if (auth == null || !auth.UserId.HasValue) return UnauthorizedOrForbidden(ctx);

            var userId = auth.UserId.Value;
            var user = await db.GetUserByIdAsync(userId);
            var rawMessages = await db.GetMessagesForUserAsync(userId);
            var devs = await db.GetDeveloperMembersAsync();
            var hws = await db.GetHardwareMembersAsync();

            var devSet = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "Developer", "Tech Support" };
            foreach (var d in devs)
            {
                var n = d.GetValueOrDefault("name")?.ToString();
                if (!string.IsNullOrEmpty(n)) devSet.Add(n);
            }
            var hwSet = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "Hardware Team", "Field Service" };
            foreach (var h in hws)
            {
                var n = h.GetValueOrDefault("name")?.ToString();
                if (!string.IsNullOrEmpty(n)) hwSet.Add(n);
            }

            var messages = rawMessages.Select(m =>
            {
                if (m.GetValueOrDefault("sender_role")?.ToString() != "admin") return m;
                var sn = m.GetValueOrDefault("sender_name")?.ToString() ?? "";
                var roleLabel = sn == "Admin" ? "Admin"
                    : devSet.Contains(sn) ? "Tech Support"
                    : hwSet.Contains(sn) ? "Field Service"
                    : "Support Team";
                return new Dictionary<string, object?>(m) { ["sender_name"] = roleLabel };
            }).ToList();

            if (ctx.Request.Query["peek"] != "1")
            {
                var changed = await db.MarkMessagesReadAsync(userId, "user");
                if (changed > 0)
                    await hub.Clients.Group("admins").SendAsync("Dispatch", "messages:read_ack", new { userId, by = "user" });
            }

            return Results.Ok(new { user, messages, adminOnline = presence.AnyAdminOnline });
        });

        // --- Admin Service Team API ---
        app.MapGet("/api/admin/conversations", async (HttpContext ctx, ChatDb db, PresenceTracker presence) =>
        {
            var auth = RequireRole(ctx, "admin", "support");
            if (auth == null) return UnauthorizedOrForbidden(ctx);

            var list = await db.GetConversationsForAdminAsync();
            if (auth.Role == "support" && !string.IsNullOrEmpty(auth.Name))
            {
                list = list.Where(c =>
                {
                    var assigned = c.GetValueOrDefault("assigned_to")?.ToString() ?? "";
                    return string.IsNullOrEmpty(assigned) || string.Equals(assigned, auth.Name, StringComparison.OrdinalIgnoreCase);
                }).ToList();
            }
            var conversations = list.Select(c => new Dictionary<string, object?>(c)
            {
                ["online"] = presence.IsUserOnline(ToLong(c.GetValueOrDefault("user_id"))),
            }).ToList();
            return Results.Ok(new { conversations });
        });

        app.MapGet("/api/admin/conversations/{userId:long}/messages", async (long userId, HttpContext ctx, ChatDb db, PresenceTracker presence, IHubContext<ChatHub> hub) =>
        {
            var auth = RequireRole(ctx, "admin", "support");
            if (auth == null) return UnauthorizedOrForbidden(ctx);

            var user = await db.GetUserByIdAsync(userId);
            if (user == null) return Results.NotFound(new { error = "User not found" });

            var assignedTo = user.GetValueOrDefault("assigned_to")?.ToString() ?? "";
            if (auth.Role == "support" && !string.IsNullOrEmpty(assignedTo) &&
                !string.Equals(assignedTo, auth.Name, StringComparison.OrdinalIgnoreCase))
            {
                return Results.Json(new { error = "This chat is assigned to another support member." }, statusCode: 403);
            }

            var updated = await db.MarkMessagesReadAsync(userId, "admin");
            var messages = await db.GetMessagesForUserAsync(userId);
            if (updated > 0)
                await hub.Clients.Group($"user:{userId}").SendAsync("Dispatch", "messages:read_ack", new { by = "admin" });

            return Results.Ok(new
            {
                user = new Dictionary<string, object?>(user) { ["online"] = presence.IsUserOnline(userId) },
                messages,
            });
        });

        app.MapDelete("/api/admin/conversations/{userId:long}", async (long userId, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub, IWebHostEnvironment env) =>
        {
            var auth = RequireRole(ctx, "admin");
            if (auth == null) return UnauthorizedOrForbidden(ctx);

            var (ok, reason, fileUrls) = await db.DeleteConversationForAdminAsync(userId);
            if (!ok) return Results.NotFound(new { error = reason ?? "Not found" });

            foreach (var url in fileUrls)
            {
                if (!string.IsNullOrEmpty(url) && url.StartsWith("/uploads/", StringComparison.OrdinalIgnoreCase))
                {
                    var fn = Path.GetFileName(url);
                    await db.DeleteUploadedFileAsync(fn);
                    try { File.Delete(Path.Combine(env.ContentRootPath, "uploads", fn)); } catch { }
                }
            }

            await hub.Clients.Group($"user:{userId}").SendAsync("Dispatch", "user:conversation_deleted", null);
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_deleted", new { userId });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:team_members_updated", new { members = await db.GetTeamMembersAsync() });
            return Results.Ok(new { ok = true, userId });
        });

        app.MapGet("/api/admin/activity", async (HttpContext ctx, ChatDb db) =>
        {
            var auth = RequireRole(ctx, "admin", "support");
            if (auth == null) return UnauthorizedOrForbidden(ctx);
            long? userId = long.TryParse(ctx.Request.Query["userId"], out var uid) ? uid : null;
            return Results.Ok(new { logs = await db.GetActivityLogsAsync(userId, 200) });
        });

        app.MapGet("/api/history/activity", async (HttpContext ctx, ChatDb db) =>
        {
            if (RequireRole(ctx, "admin", "support", "developer", "hardware") == null) return UnauthorizedOrForbidden(ctx);
            long? userId = long.TryParse(ctx.Request.Query["userId"], out var uid) ? uid : null;
            return Results.Ok(new { logs = await db.GetActivityLogsAsync(userId, 300) });
        });

        // --- Staff Member Management ---
        app.MapGet("/api/admin/team-members", async (HttpContext ctx, ChatDb db) =>
        {
            if (RequireRole(ctx, "admin", "support") == null) return UnauthorizedOrForbidden(ctx);
            return Results.Ok(new { members = await db.GetTeamMembersAsync() });
        });

        app.MapPost("/api/admin/team-members", async (HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            if (!IsMasterAdmin(ctx)) return ForbiddenMasterAdmin(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var name = GetString(body, "name").Trim();
            var email = GetString(body, "email").Trim().ToLowerInvariant();
            var password = GetString(body, "password");
            if (string.IsNullOrEmpty(name) || !IsValidEmail(email) || password.Length < 4)
                return Results.BadRequest(new { error = "Name, valid email, and password (4+ chars) are required." });

            var (ok, reason, member, members) = await db.AddTeamMemberAsync(name, email, password);
            if (!ok) return Results.BadRequest(new { error = reason });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:team_members_updated", new { members });
            return Results.Ok(new { ok = true, member, members });
        });

        app.MapPut("/api/admin/team-members/{memberId:long}/password", async (long memberId, HttpContext ctx, ChatDb db) =>
        {
            if (!IsMasterAdmin(ctx)) return ForbiddenMasterAdmin(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var (ok, reason) = await db.UpdateStaffMemberPasswordAsync("team_members", memberId, GetString(body, "password"));
            return ok ? Results.Ok(new { ok = true }) : Results.BadRequest(new { error = reason });
        });

        app.MapDelete("/api/admin/team-members/{memberId:long}", async (long memberId, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            if (!IsMasterAdmin(ctx)) return ForbiddenMasterAdmin(ctx);
            var (ok, reason, members) = await db.RemoveTeamMemberAsync(memberId);
            if (!ok) return Results.BadRequest(new { error = reason });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:team_members_updated", new { members });
            return Results.Ok(new { ok = true, members });
        });

        app.MapGet("/api/admin/developers", async (HttpContext ctx, ChatDb db) =>
        {
            if (RequireRole(ctx, "admin", "support") == null) return UnauthorizedOrForbidden(ctx);
            return Results.Ok(new { members = await db.GetDeveloperMembersAsync() });
        });

        app.MapPost("/api/admin/developers", async (HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            if (!IsMasterAdmin(ctx)) return ForbiddenMasterAdmin(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var name = GetString(body, "name").Trim();
            var email = GetString(body, "email").Trim().ToLowerInvariant();
            var password = GetString(body, "password");
            if (string.IsNullOrEmpty(name) || !IsValidEmail(email) || password.Length < 4)
                return Results.BadRequest(new { error = "Name, valid email, and password (4+ chars) are required." });

            var (ok, reason, member, members) = await db.AddDeveloperMemberAsync(name, email, password);
            if (!ok) return Results.BadRequest(new { error = reason });
            await hub.Clients.Group("developers").SendAsync("Dispatch", "dev:members_updated", new { members });
            return Results.Ok(new { ok = true, member, members });
        });

        app.MapPut("/api/admin/developers/{memberId:long}/password", async (long memberId, HttpContext ctx, ChatDb db) =>
        {
            if (!IsMasterAdmin(ctx)) return ForbiddenMasterAdmin(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var (ok, reason) = await db.UpdateStaffMemberPasswordAsync("developer_members", memberId, GetString(body, "password"));
            return ok ? Results.Ok(new { ok = true }) : Results.BadRequest(new { error = reason });
        });

        app.MapDelete("/api/admin/developers/{memberId:long}", async (long memberId, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            if (!IsMasterAdmin(ctx)) return ForbiddenMasterAdmin(ctx);
            var (ok, reason, members) = await db.RemoveDeveloperMemberAsync(memberId);
            if (!ok) return Results.BadRequest(new { error = reason });
            await hub.Clients.Group("developers").SendAsync("Dispatch", "dev:members_updated", new { members });
            return Results.Ok(new { ok = true, members });
        });

        app.MapGet("/api/admin/hardware-members", async (HttpContext ctx, ChatDb db) =>
        {
            if (RequireRole(ctx, "admin", "support") == null) return UnauthorizedOrForbidden(ctx);
            return Results.Ok(new { members = await db.GetHardwareMembersAsync() });
        });

        app.MapPost("/api/admin/hardware-members", async (HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            if (!IsMasterAdmin(ctx)) return ForbiddenMasterAdmin(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var name = GetString(body, "name").Trim();
            var email = GetString(body, "email").Trim().ToLowerInvariant();
            var password = GetString(body, "password");
            if (string.IsNullOrEmpty(name) || !IsValidEmail(email) || password.Length < 4)
                return Results.BadRequest(new { error = "Name, valid email, and password (4+ chars) are required." });

            var (ok, reason, member, members) = await db.AddHardwareMemberAsync(name, email, password);
            if (!ok) return Results.BadRequest(new { error = reason });
            await hub.Clients.Group("hardware").SendAsync("Dispatch", "hw:members_updated", new { members });
            return Results.Ok(new { ok = true, member, members });
        });

        app.MapPut("/api/admin/hardware-members/{memberId:long}/password", async (long memberId, HttpContext ctx, ChatDb db) =>
        {
            if (!IsMasterAdmin(ctx)) return ForbiddenMasterAdmin(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var (ok, reason) = await db.UpdateStaffMemberPasswordAsync("hardware_members", memberId, GetString(body, "password"));
            return ok ? Results.Ok(new { ok = true }) : Results.BadRequest(new { error = reason });
        });

        app.MapDelete("/api/admin/hardware-members/{memberId:long}", async (long memberId, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            if (!IsMasterAdmin(ctx)) return ForbiddenMasterAdmin(ctx);
            var (ok, reason, members) = await db.RemoveHardwareMemberAsync(memberId);
            if (!ok) return Results.BadRequest(new { error = reason });
            await hub.Clients.Group("hardware").SendAsync("Dispatch", "hw:members_updated", new { members });
            return Results.Ok(new { ok = true, members });
        });

        // --- Conversation Assignment, Status, Query & Escalations ---
        app.MapPut("/api/admin/conversations/{userId:long}/assign", async (long userId, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            if (RequireRole(ctx, "admin", "support") == null) return UnauthorizedOrForbidden(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var assignedTo = GetString(body, "assignedTo").Trim();
            var (ok, reason, assigned) = await db.AssignConversationAsync(userId, assignedTo);
            if (!ok) return Results.NotFound(new { error = reason });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_assigned", new { userId, assignedTo = assigned });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:team_members_updated", new { members = await db.GetTeamMembersAsync() });
            return Results.Ok(new { ok = true, userId, assignedTo = assigned });
        });

        app.MapPut("/api/admin/conversations/{userId:long}/status", async (long userId, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            if (RequireRole(ctx, "admin", "support") == null) return UnauthorizedOrForbidden(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var status = GetString(body, "status").Trim().ToLowerInvariant();
            if (string.IsNullOrEmpty(status)) status = "open";
            var note = GetString(body, "note").Trim();
            var (ok, reason, chatStatus, historyNote) = await db.UpdateConversationStatusAsync(userId, status, note);
            if (!ok) return Results.NotFound(new { error = reason });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_status", new { userId, chatStatus });
            return Results.Ok(new { ok = true, userId, chatStatus, historyNote });
        });

        app.MapPut("/api/admin/conversations/{userId:long}/query", async (long userId, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            var auth = RequireRole(ctx, "admin", "support");
            if (auth == null) return UnauthorizedOrForbidden(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var queryText = GetString(body, "query").Trim();
            var actorName = auth.Role == "support" ? auth.Name : "Admin";
            await db.UpdateCustomerQueryAsync(userId, queryText, actorName);
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_query", new { userId, customerQuery = queryText });
            return Results.Ok(new { ok = true, userId, customerQuery = queryText });
        });

        app.MapPut("/api/admin/conversations/{userId:long}/escalate", async (long userId, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            var auth = RequireRole(ctx, "admin", "support");
            if (auth == null) return UnauthorizedOrForbidden(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var escalated = GetBool(body, "escalated");
            var note = GetString(body, "note").Trim();
            var assignedDev = GetString(body, "assignedDev").Trim();
            var escalatedBy = !auth.IsMasterAdmin ? auth.Name : "";

            var (ok, reason, flag, escNote, dev, by) = await db.EscalateConversationToDevAsync(userId, escalated, note, assignedDev, escalatedBy);
            if (!ok) return Results.NotFound(new { error = reason });

            var payload = new { ok = true, userId, escalatedToDev = flag, escalationNote = escNote, assignedDev = dev, escalatedBy = by };
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_escalated", payload);
            if (escalated)
            {
                var devConvs = await db.GetConversationsForDeveloperAsync();
                var conv = devConvs.FirstOrDefault(c => ToLong(c.GetValueOrDefault("user_id")) == userId);
                await hub.Clients.Group("developers").SendAsync("Dispatch", "dev:chat_escalated", new { conversation = conv });
            }
            else
            {
                await hub.Clients.Group("developers").SendAsync("Dispatch", "dev:chat_removed", new { userId });
            }
            return Results.Ok(payload);
        });

        app.MapPut("/api/admin/conversations/{userId:long}/hardware", async (long userId, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            var auth = RequireRole(ctx, "admin", "support");
            if (auth == null) return UnauthorizedOrForbidden(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var escalated = GetBool(body, "escalated");
            var note = GetString(body, "note").Trim();
            var assignedHw = GetString(body, "assignedHw").Trim();
            var escalatedBy = auth.Role == "support" ? auth.Name : (auth.IsMasterAdmin ? "Admin" : "");

            var (ok, reason, flag, hwNote, hw, by) = await db.EscalateConversationToHardwareAsync(userId, escalated, note, escalatedBy, assignedHw);
            if (!ok) return Results.NotFound(new { error = reason });

            var payload = new { ok = true, userId, escalatedToHw = flag, hwNote, assignedHw = hw, hwEscalatedBy = by };
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_hardware", payload);
            if (escalated)
            {
                var hwConvs = await db.GetConversationsForHardwareAsync();
                var conv = hwConvs.FirstOrDefault(c => ToLong(c.GetValueOrDefault("user_id")) == userId);
                await hub.Clients.Group("hardware").SendAsync("Dispatch", "hw:chat_escalated", new { conversation = conv });
            }
            else
            {
                await hub.Clients.Group("hardware").SendAsync("Dispatch", "hw:chat_removed", new { userId });
            }
            return Results.Ok(payload);
        });

        app.MapPut("/api/admin/conversations/{userId:long}/escalate-admin", async (long userId, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            var auth = RequireRole(ctx, "admin", "support");
            if (auth == null) return UnauthorizedOrForbidden(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var escalated = GetBool(body, "escalated");
            var note = GetString(body, "note").Trim();
            var escalatedBy = auth.Role == "support" ? auth.Name : (auth.IsMasterAdmin ? "Admin" : "");

            var (ok, reason, flag, adminNote, by) = await db.EscalateConversationToAdminAsync(userId, escalated, note, escalatedBy);
            if (!ok) return Results.NotFound(new { error = reason });

            var user = await db.GetUserByIdAsync(userId);
            var customerName = user != null ? ChatDb.ToStr(user.GetValueOrDefault("name")) : "";
            var shopName = user != null ? ChatDb.ToStr(user.GetValueOrDefault("shop_name")) : "";
            var payload = new { ok = true, userId, escalatedToAdmin = flag, adminNote, adminEscalatedBy = by, customerName, shopName };

            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_admin", payload);
            if (escalated)
            {
                await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:admin_request_alert", new
                {
                    userId,
                    customerName,
                    shopName,
                    note = adminNote,
                    escalatedBy = by,
                });
            }
            return Results.Ok(payload);
        });

        app.MapPost("/api/admin/external-call", async (HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            var auth = RequireRole(ctx, "admin", "support");
            if (auth == null) return UnauthorizedOrForbidden(ctx);
            var body = await ReadJsonBodyAsync(ctx);

            var customerName = GetString(body, "customerName").Trim();
            var phone = GetString(body, "phone").Trim();
            var shopName = GetString(body, "shopName").Trim();
            var location = GetString(body, "location").Trim();
            var query = GetString(body, "query").Trim();
            var assignedTo = GetString(body, "assignedTo").Trim();
            var assignedDev = GetString(body, "assignedDev").Trim();
            var assignedHw = GetString(body, "assignedHw").Trim();
            var sendToAdmin = GetBool(body, "sendToAdmin");

            if (string.IsNullOrEmpty(phone)) return Results.BadRequest(new { error = "Phone number is required." });
            if (string.IsNullOrEmpty(shopName)) return Results.BadRequest(new { error = "Shop name is required." });
            if (string.IsNullOrEmpty(location)) return Results.BadRequest(new { error = "Location is required." });

            var actorName = auth.Role == "support" ? auth.Name : "Admin";
            if (string.IsNullOrEmpty(assignedTo) && auth.Role == "support")
                assignedTo = auth.Name;

            var (user, message) = await db.CreateExternalCallAsync(
                customerName, phone, shopName, location, query,
                assignedTo, assignedDev, assignedHw, sendToAdmin, actorName);

            var userId = ToLong(user.GetValueOrDefault("id"));
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:new_user_message", new
            {
                user = new
                {
                    id = userId,
                    email = user.GetValueOrDefault("email") ?? "",
                    name = user.GetValueOrDefault("name") ?? "",
                    phone = user.GetValueOrDefault("phone") ?? "",
                    shop_name = user.GetValueOrDefault("shop_name") ?? "",
                    assigned_to = user.GetValueOrDefault("assigned_to") ?? "",
                    chat_status = user.GetValueOrDefault("chat_status") ?? "pending",
                    avatar_url = user.GetValueOrDefault("avatar_url") ?? "",
                    location = user.GetValueOrDefault("location") ?? "",
                    online = false,
                },
                message,
            });

            if (!string.IsNullOrEmpty(assignedDev))
            {
                var devConvs = await db.GetConversationsForDeveloperAsync();
                var devConv = devConvs.FirstOrDefault(c => ToLong(c.GetValueOrDefault("user_id")) == userId);
                await hub.Clients.Group("developers").SendAsync("Dispatch", "dev:chat_escalated", new { conversation = devConv });
            }
            if (!string.IsNullOrEmpty(assignedHw))
            {
                var hwConvs = await db.GetConversationsForHardwareAsync();
                var hwConv = hwConvs.FirstOrDefault(c => ToLong(c.GetValueOrDefault("user_id")) == userId);
                await hub.Clients.Group("hardware").SendAsync("Dispatch", "hw:chat_escalated", new { conversation = hwConv });
            }
            if (sendToAdmin)
            {
                await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:admin_request_alert", new
                {
                    userId,
                    customerName = user.GetValueOrDefault("name"),
                    shopName = user.GetValueOrDefault("shop_name"),
                    note = query,
                    escalatedBy = actorName,
                });
            }

            return Results.Ok(new { ok = true, userId, user, message });
        });

        app.MapPut("/api/admin/conversations/{userId:long}/admin-done", async (long userId, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            if (RequireRole(ctx, "admin") == null) return UnauthorizedOrForbidden(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var note = GetString(body, "note").Trim();

            var (ok, reason, doneNote, customerName, shopName) = await db.CompleteAdminEscalationAsync(userId, note, "Admin");
            if (!ok) return Results.NotFound(new { error = reason });

            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_admin", new
            {
                userId,
                escalatedToAdmin = 0,
                adminNote = "",
                adminDoneNote = doneNote,
            });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:admin_done_alert", new
            {
                userId,
                customerName,
                shopName,
                note = doneNote,
                actorName = "Admin",
            });
            return Results.Ok(new { ok = true, userId, note = doneNote, customerName, shopName, actorName = "Admin" });
        });

        // --- Developer Escalation API ---
        app.MapGet("/api/developer/conversations", async (HttpContext ctx, ChatDb db, PresenceTracker presence) =>
        {
            var auth = RequireRole(ctx, "developer");
            if (auth == null) return UnauthorizedOrForbidden(ctx);
            var list = await db.GetConversationsForDeveloperAsync();
            if (!auth.IsMasterDev && !string.IsNullOrEmpty(auth.Name))
            {
                list = list.Where(c =>
                {
                    var ad = c.GetValueOrDefault("assigned_dev")?.ToString() ?? "";
                    return string.IsNullOrEmpty(ad) || string.Equals(ad, auth.Name, StringComparison.OrdinalIgnoreCase);
                }).ToList();
            }
            var conversations = list.Select(c => new Dictionary<string, object?>(c)
            {
                ["online"] = presence.IsUserOnline(ToLong(c.GetValueOrDefault("user_id"))),
            }).ToList();
            return Results.Ok(new { conversations });
        });

        app.MapGet("/api/developer/conversations/{userId:long}/messages", async (long userId, HttpContext ctx, ChatDb db, PresenceTracker presence) =>
        {
            if (RequireRole(ctx, "developer") == null) return UnauthorizedOrForbidden(ctx);
            var user = await db.GetUserByIdAsync(userId);
            if (user == null || ToLong(user.GetValueOrDefault("escalated_to_dev")) != 1)
                return Results.NotFound(new { error = "Escalated conversation not found" });

            var messages = await db.GetMessagesForUserAsync(userId);
            return Results.Ok(new { user = new Dictionary<string, object?>(user) { ["online"] = presence.IsUserOnline(userId) }, messages });
        });

        app.MapPut("/api/developer/conversations/{userId:long}/resolve", async (long userId, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            var auth = RequireRole(ctx, "developer");
            if (auth == null) return UnauthorizedOrForbidden(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var note = GetString(body, "note").Trim();
            if (string.IsNullOrEmpty(note)) note = "Fixed by Tech Support";
            var actorName = !auth.IsMasterDev ? auth.Name : "";

            var (ok, reason, doneNote, resolvedBy) = await db.CompleteDeveloperEscalationAsync(userId, note, actorName);
            if (!ok) return Results.NotFound(new { error = reason });

            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_status", new { userId, chatStatus = "pending" });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_escalated", new
            {
                userId,
                escalatedToDev = 0,
                escalationNote = "",
                devDoneNote = doneNote,
            });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:dev_completed", new
            {
                userId,
                note = doneNote,
                actorName = resolvedBy,
            });
            await hub.Clients.Group("developers").SendAsync("Dispatch", "dev:chat_removed", new { userId });
            return Results.Ok(new { ok = true, userId, note = doneNote });
        });

        app.MapGet("/api/developer/members", async (HttpContext ctx, ChatDb db) =>
        {
            if (RequireRole(ctx, "developer") == null) return UnauthorizedOrForbidden(ctx);
            return Results.Ok(new { members = await db.GetDeveloperMembersAsync() });
        });

        app.MapPost("/api/developer/members", (HttpContext ctx) =>
            RequireRole(ctx, "developer") == null ? UnauthorizedOrForbidden(ctx) : Results.Json(new { error = "Only Master Admin can add Tech Support members." }, statusCode: 403));

        app.MapDelete("/api/developer/members/{memberId:long}", (HttpContext ctx) =>
            RequireRole(ctx, "developer") == null ? UnauthorizedOrForbidden(ctx) : Results.Json(new { error = "Only Master Admin can remove Tech Support members." }, statusCode: 403));

        app.MapPut("/api/developer/conversations/{userId:long}/assign", async (long userId, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            if (RequireRole(ctx, "developer") == null) return UnauthorizedOrForbidden(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var assignedDev = GetString(body, "assignedDev").Trim();
            var existingUser = await db.GetUserByIdAsync(userId);
            var (ok, reason, dev) = await db.AssignDeveloperConversationAsync(userId, assignedDev);
            if (!ok) return Results.NotFound(new { error = reason });

            await hub.Clients.Group("developers").SendAsync("Dispatch", "dev:chat_assigned", new { userId, assignedDev = dev });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_escalated", new
            {
                userId,
                escalatedToDev = existingUser != null && ToLong(existingUser.GetValueOrDefault("escalated_to_dev")) != 0 ? ToLong(existingUser.GetValueOrDefault("escalated_to_dev")) : 1,
                escalationNote = existingUser != null ? ChatDb.ToStr(existingUser.GetValueOrDefault("escalation_note")) : "",
                assignedDev = dev,
            });
            await hub.Clients.Group("developers").SendAsync("Dispatch", "dev:members_updated", new { members = await db.GetDeveloperMembersAsync() });
            return Results.Ok(new { ok = true, userId, assignedDev = dev });
        });

        app.MapPut("/api/developer/conversations/{userId:long}/request-reassign", async (long userId, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            var auth = RequireRole(ctx, "developer");
            if (auth == null) return UnauthorizedOrForbidden(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var reason = GetString(body, "reason").Trim();
            var devName = !string.IsNullOrEmpty(auth.Name) ? auth.Name : "Tech Support";
            var existingUser = await db.GetUserByIdAsync(userId);
            if (existingUser == null) return Results.NotFound(new { error = "Conversation not found" });

            var (ok, err, _) = await db.AssignDeveloperConversationAsync(userId, "");
            if (!ok) return Results.NotFound(new { error = err });

            await db.LogActivityAsync(
                userId,
                ChatDb.ToStr(existingUser.GetValueOrDefault("name")),
                ChatDb.ToStr(existingUser.GetValueOrDefault("shop_name")),
                "escalated",
                devName,
                $"{devName} is busy — requested Support to reassign another Tech Support member{(string.IsNullOrEmpty(reason) ? "" : $" ({reason})")}"
            );
            await hub.Clients.Group("developers").SendAsync("Dispatch", "dev:chat_assigned", new { userId, assignedDev = "" });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_escalated", new
            {
                userId,
                escalatedToDev = 1,
                escalationNote = ChatDb.ToStr(existingUser.GetValueOrDefault("escalation_note")),
                assignedDev = "",
            });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:dev_reassign_request", new
            {
                userId,
                customerName = existingUser.GetValueOrDefault("name"),
                shopName = existingUser.GetValueOrDefault("shop_name"),
                developerName = devName,
                reason,
            });
            return Results.Ok(new { ok = true, userId, developerName = devName });
        });

        app.MapGet("/api/developer/activity", async (HttpContext ctx, ChatDb db) =>
        {
            if (RequireRole(ctx, "developer") == null) return UnauthorizedOrForbidden(ctx);
            long? userId = long.TryParse(ctx.Request.Query["userId"], out var uid) ? uid : null;
            var limit = int.TryParse(ctx.Request.Query["limit"], out var l) ? l : 200;
            return Results.Ok(new { logs = await db.GetActivityLogsAsync(userId, limit) });
        });

        // --- History & Analytics API ---
        app.MapGet("/api/history", async (HttpContext ctx, ChatDb db) =>
        {
            if (RequireRole(ctx, "admin", "support", "developer", "hardware") == null) return UnauthorizedOrForbidden(ctx);
            var fromIso = ctx.Request.Query["fromIso"].ToString().Trim();
            var toIso = ctx.Request.Query["toIso"].ToString().Trim();
            var tzOffset = int.TryParse(ctx.Request.Query["tzOffset"], out var tz) ? tz : 330;
            var rows = await db.GetOverallHistoryAsync(fromIso, toIso, tzOffset);
            return Results.Ok(new { rows });
        });

        app.MapGet("/api/history/members", async (HttpContext ctx, ChatDb db) =>
        {
            if (RequireRole(ctx, "admin", "support", "developer", "hardware") == null) return UnauthorizedOrForbidden(ctx);
            var supportMembers = await db.GetTeamMembersAsync();
            var developerMembers = await db.GetDeveloperMembersAsync();
            var hardwareMembers = await db.GetHardwareMembersAsync();
            return Results.Ok(new { supportMembers, developerMembers, hardwareMembers });
        });

        app.MapGet("/api/history/dashboard", async (HttpContext ctx, ChatDb db) =>
        {
            if (RequireRole(ctx, "admin", "support", "developer", "hardware") == null) return UnauthorizedOrForbidden(ctx);
            var period = ctx.Request.Query["period"].ToString().Trim().ToLowerInvariant();
            if (string.IsNullOrEmpty(period)) period = "overall";
            return Results.Ok(await db.GetDashboardStatsAsync(period));
        });

        app.MapPost("/api/chat/feedback", async (HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            var auth = RequireRole(ctx, "user");
            if (auth == null || !auth.UserId.HasValue) return UnauthorizedOrForbidden(ctx);
            var userId = auth.UserId.Value;
            var body = await ReadJsonBodyAsync(ctx);
            var rating = (int)Math.Clamp(GetLong(body, "rating") == 0 ? 5 : GetLong(body, "rating"), 1, 5);
            var quickTags = GetString(body, "quickTags").Trim();
            var comment = GetString(body, "comment").Trim();

            var (ok, reason, feedback) = await db.SaveFeedbackAsync(userId, rating, quickTags, comment);
            if (!ok || feedback == null) return Results.NotFound(new { error = reason });

            var starsText = new string('★', rating) + new string('☆', 5 - rating);
            var summaryBody = $"⭐ Service Rating: {starsText} ({rating}/5)" +
                (string.IsNullOrEmpty(quickTags) ? "" : $" • {quickTags}") +
                (string.IsNullOrEmpty(comment) ? "" : $"\n\"{comment}\"");
            var msg = await db.AddMessageAsync(userId, "user", summaryBody, "sent", "text", "", "", "", "", null, "", "");
            await hub.Clients.Group($"user:{userId}").SendAsync("Dispatch", "chat:new_message", msg);
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:new_user_message", new { userId, message = msg });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:feedback_received", new { feedback });
            return Results.Ok(new { ok = true, feedback, message = msg });
        });

        app.MapPut("/api/history/{userId:long}", async (long userId, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            var auth = RequireRole(ctx, "admin", "support", "developer", "hardware");
            if (auth == null) return UnauthorizedOrForbidden(ctx);
            var existing = await db.GetUserByIdAsync(userId);
            if (existing == null) return Results.NotFound(new { error = "User not found" });
            if (string.Equals(ChatDb.ToStr(existing.GetValueOrDefault("chat_status")), "resolved", StringComparison.OrdinalIgnoreCase))
                return Results.Json(new { error = "Resolved tickets cannot be edited." }, statusCode: 403);
            var body = await ReadJsonBodyAsync(ctx);
            var actorName = auth.Role == "support" ? auth.Name : "Admin";
            var customerQuery = GetString(body, "customerQuery");
            var assignedTo = GetString(body, "assignedTo");
            var assignedDev = GetString(body, "assignedDev");
            var assignedHw = GetString(body, "assignedHw");
            var chatStatus = GetString(body, "chatStatus");
            if (string.IsNullOrEmpty(chatStatus)) chatStatus = "open";
            var historyNote = GetString(body, "historyNote");

            var (ok, reason) = await db.UpdateHistoryRowAsync(
                userId, customerQuery, assignedTo, assignedDev, assignedHw, chatStatus, historyNote, actorName);
            if (!ok) return Results.NotFound(new { error = reason });

            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_status", new { userId, chatStatus = chatStatus.ToLowerInvariant() });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_assigned", new { userId, assignedTo = assignedTo.Trim() });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_query", new { userId, customerQuery = customerQuery.Trim() });
            return Results.Ok(new { ok = true, userId });
        });

        // --- Follow-up Reminders ---
        app.MapGet("/api/reminders", async (HttpContext ctx, ChatDb db) =>
        {
            var auth = RequireRole(ctx, "admin", "support", "developer", "hardware");
            if (auth == null) return UnauthorizedOrForbidden(ctx);
            var ownerKey = $"{auth.Role}:{auth.Name.Trim().ToLowerInvariant()}";
            return Results.Ok(new { reminders = await db.GetRemindersAsync(ownerKey) });
        });

        app.MapPost("/api/reminders", async (HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            var auth = RequireRole(ctx, "admin", "support", "developer", "hardware");
            if (auth == null) return UnauthorizedOrForbidden(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var userId = GetLong(body, "userId");
            var remindAt = GetString(body, "remindAt").Trim();
            var note = GetString(body, "note").Trim();
            var createdBy = !string.IsNullOrEmpty(auth.Name) ? auth.Name : (auth.Role == "admin" ? "Admin" : "Support Team");
            var ownerKey = $"{auth.Role}:{createdBy.Trim().ToLowerInvariant()}";

            var (ok, reason, reminder) = await db.CreateReminderAsync(userId, remindAt, note, createdBy, auth.Role, ownerKey);
            if (!ok) return Results.BadRequest(new { error = reason });

            await hub.Clients.Groups("admins", "developers", "hardware").SendAsync("Dispatch", "reminders:updated", new { reminder });
            return Results.Ok(new { ok = true, reminder });
        });

        app.MapPut("/api/reminders/{id:long}/done", async (long id, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            var auth = RequireRole(ctx, "admin", "support", "developer", "hardware");
            if (auth == null) return UnauthorizedOrForbidden(ctx);
            var ownerKey = $"{auth.Role}:{auth.Name.Trim().ToLowerInvariant()}";
            await db.MarkReminderDoneAsync(id, ownerKey);
            await hub.Clients.Groups("admins", "developers", "hardware").SendAsync("Dispatch", "reminders:updated", new { id });
            return Results.Ok(new { ok = true, id });
        });

        app.MapDelete("/api/reminders/{id:long}", async (long id, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            var auth = RequireRole(ctx, "admin", "support", "developer", "hardware");
            if (auth == null) return UnauthorizedOrForbidden(ctx);
            var ownerKey = $"{auth.Role}:{auth.Name.Trim().ToLowerInvariant()}";
            await db.DeleteReminderAsync(id, ownerKey);
            await hub.Clients.Groups("admins", "developers", "hardware").SendAsync("Dispatch", "reminders:updated", new { id });
            return Results.Ok(new { ok = true, id });
        });

        // --- Google Sheet Sync ---
        app.MapPost("/api/history/sync-sheet", async (HttpContext ctx, AppConfig config, IHttpClientFactory httpFactory) =>
        {
            if (RequireRole(ctx, "admin", "support", "developer", "hardware") == null) return UnauthorizedOrForbidden(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var targetUrl = GetString(body, "webhookUrl").Trim();
            if (string.IsNullOrEmpty(targetUrl)) targetUrl = config.DefaultSheetWebhook;
            if (string.IsNullOrEmpty(targetUrl)) targetUrl = DefaultSheetWebhook;

            if (!Regex.IsMatch(targetUrl, @"^https://script\.google\.com/macros/", RegexOptions.IgnoreCase))
            {
                return Results.BadRequest(new
                {
                    needsSetup = true,
                    error = "Please configure your Google Apps Script Web App URL for the Google Sheet.",
                });
            }

            var headers = body.HasValue && body.Value.TryGetProperty("headers", out var hEl) ? hEl : JsonDocument.Parse("[]").RootElement;
            var rows = body.HasValue && body.Value.TryGetProperty("rows", out var rEl) ? rEl : JsonDocument.Parse("[]").RootElement;
            var rowCount = rows.ValueKind == JsonValueKind.Array ? rows.GetArrayLength() : 0;
            var mode = GetString(body, "mode").Trim();
            if (string.IsNullOrEmpty(mode)) mode = "upsert_date";
            var targetDate = GetString(body, "targetDate").Trim();

            try
            {
                var client = httpFactory.CreateClient();
                var payload = JsonSerializer.Serialize(new
                {
                    sheetId = "17VVfgPIqFk0x8No7nOdTgMhc88QLE1MYBIG-tgLhtn4",
                    headers,
                    rows,
                    mode,
                    targetDate,
                });
                using var content = new StringContent(payload, Encoding.UTF8, "application/json");
                var resp = await client.PostAsync(targetUrl, content);
                if (!resp.IsSuccessStatusCode)
                {
                    var txt = await resp.Content.ReadAsStringAsync();
                    return Results.Json(new { error = $"Google Sheet responded with HTTP {(int)resp.StatusCode}: {txt[..Math.Min(txt.Length, 140)]}" }, statusCode: 502);
                }
                return Results.Ok(new { ok = true, count = rowCount });
            }
            catch (Exception ex)
            {
                return Results.Json(new { error = ex.Message }, statusCode: 502);
            }
        });

        // --- Hardware & Field Service API ---
        app.MapGet("/api/hardware/conversations", async (HttpContext ctx, ChatDb db, PresenceTracker presence) =>
        {
            var auth = RequireRole(ctx, "hardware");
            if (auth == null) return UnauthorizedOrForbidden(ctx);
            var list = await db.GetConversationsForHardwareAsync();
            if (!string.IsNullOrEmpty(auth.Name))
            {
                list = list.Where(c =>
                {
                    var ah = c.GetValueOrDefault("assigned_hw")?.ToString() ?? "";
                    return string.IsNullOrEmpty(ah) || string.Equals(ah, auth.Name, StringComparison.OrdinalIgnoreCase);
                }).ToList();
            }
            var conversations = list.Select(c => new Dictionary<string, object?>(c)
            {
                ["online"] = presence.IsUserOnline(ToLong(c.GetValueOrDefault("user_id"))),
            }).ToList();
            return Results.Ok(new { conversations });
        });

        app.MapGet("/api/hardware/activity", async (HttpContext ctx, ChatDb db) =>
        {
            if (RequireRole(ctx, "hardware") == null) return UnauthorizedOrForbidden(ctx);
            long? userId = long.TryParse(ctx.Request.Query["userId"], out var uid) ? uid : null;
            var limit = int.TryParse(ctx.Request.Query["limit"], out var l) ? l : 200;
            return Results.Ok(new { logs = await db.GetActivityLogsAsync(userId, limit) });
        });

        app.MapGet("/api/hardware/conversations/{userId:long}/messages", async (long userId, HttpContext ctx, ChatDb db, PresenceTracker presence) =>
        {
            if (RequireRole(ctx, "hardware") == null) return UnauthorizedOrForbidden(ctx);
            var user = await db.GetUserByIdAsync(userId);
            if (user == null || ToLong(user.GetValueOrDefault("escalated_to_hw")) != 1)
                return Results.NotFound(new { error = "Hardware & Field request not found" });

            var messages = await db.GetMessagesForUserAsync(userId);
            return Results.Ok(new { user = new Dictionary<string, object?>(user) { ["online"] = presence.IsUserOnline(userId) }, messages });
        });

        app.MapPut("/api/hardware/conversations/{userId:long}/assign", async (long userId, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            if (RequireRole(ctx, "hardware") == null) return UnauthorizedOrForbidden(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var assignedHw = GetString(body, "assignedHw").Trim();
            var existingUser = await db.GetUserByIdAsync(userId);
            var (ok, reason, hw) = await db.AssignHardwareConversationAsync(userId, assignedHw);
            if (!ok) return Results.NotFound(new { error = reason });

            await hub.Clients.Group("hardware").SendAsync("Dispatch", "hw:chat_assigned", new { userId, assignedHw = hw });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_hardware", new
            {
                userId,
                escalatedToHw = existingUser != null && ToLong(existingUser.GetValueOrDefault("escalated_to_hw")) != 0 ? ToLong(existingUser.GetValueOrDefault("escalated_to_hw")) : 1,
                hwNote = existingUser != null ? ChatDb.ToStr(existingUser.GetValueOrDefault("hw_note")) : "",
                assignedHw = hw,
            });
            await hub.Clients.Group("hardware").SendAsync("Dispatch", "hw:members_updated", new { members = await db.GetHardwareMembersAsync() });
            return Results.Ok(new { ok = true, userId, assignedHw = hw });
        });

        app.MapPut("/api/hardware/conversations/{userId:long}/request-reassign", async (long userId, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            var auth = RequireRole(ctx, "hardware");
            if (auth == null) return UnauthorizedOrForbidden(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var reason = GetString(body, "reason").Trim();
            var hwName = !string.IsNullOrEmpty(auth.Name) ? auth.Name : "Field Service";
            var existingUser = await db.GetUserByIdAsync(userId);
            if (existingUser == null) return Results.NotFound(new { error = "Conversation not found" });

            var (ok, err, _) = await db.AssignHardwareConversationAsync(userId, "");
            if (!ok) return Results.NotFound(new { error = err });

            await db.LogActivityAsync(
                userId,
                ChatDb.ToStr(existingUser.GetValueOrDefault("name")),
                ChatDb.ToStr(existingUser.GetValueOrDefault("shop_name")),
                "hardware",
                hwName,
                $"{hwName} is busy — requested Support to reassign another field technician{(string.IsNullOrEmpty(reason) ? "" : $" ({reason})")}"
            );
            await hub.Clients.Group("hardware").SendAsync("Dispatch", "hw:chat_assigned", new { userId, assignedHw = "" });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_hardware", new
            {
                userId,
                escalatedToHw = 1,
                hwNote = ChatDb.ToStr(existingUser.GetValueOrDefault("hw_note")),
                assignedHw = "",
            });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:hw_reassign_request", new
            {
                userId,
                customerName = existingUser.GetValueOrDefault("name"),
                shopName = existingUser.GetValueOrDefault("shop_name"),
                techName = hwName,
                reason,
            });
            return Results.Ok(new { ok = true, userId, techName = hwName });
        });

        app.MapPut("/api/hardware/conversations/{userId:long}/resolve", async (long userId, HttpContext ctx, ChatDb db, IHubContext<ChatHub> hub) =>
        {
            var auth = RequireRole(ctx, "hardware");
            if (auth == null) return UnauthorizedOrForbidden(ctx);
            var body = await ReadJsonBodyAsync(ctx);
            var note = GetString(body, "note").Trim();
            if (string.IsNullOrEmpty(note)) note = "Completed by Field Service";

            var (ok, reason, doneNote, resolvedBy) = await db.CompleteHardwareEscalationAsync(userId, note, auth.Name);
            if (!ok) return Results.NotFound(new { error = reason });

            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_status", new { userId, chatStatus = "pending" });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:conversation_hardware", new
            {
                userId,
                escalatedToHw = 0,
                hwNote = "",
                hwDoneNote = doneNote,
            });
            await hub.Clients.Group("admins").SendAsync("Dispatch", "admin:hw_completed", new
            {
                userId,
                note = doneNote,
                actorName = resolvedBy,
            });
            await hub.Clients.Group("hardware").SendAsync("Dispatch", "hw:chat_removed", new { userId });
            return Results.Ok(new { ok = true, userId, note = doneNote });
        });

        app.MapGet("/api/hardware/members", async (HttpContext ctx, ChatDb db) =>
        {
            if (RequireRole(ctx, "hardware") == null) return UnauthorizedOrForbidden(ctx);
            return Results.Ok(new { members = await db.GetHardwareMembersAsync() });
        });
    }

    // --- Helpers ---
    private static bool IsValidEmail(string email) => EmailRegex.IsMatch(email);

    private static async Task EnsureWelcomeMessageAsync(ChatDb db, Dictionary<string, object?> user)
    {
        var userId = ToLong(user.GetValueOrDefault("id"));
        if (userId <= 0) return;
        var existing = await db.GetMessagesForUserAsync(userId);
        if (existing.Count == 0)
        {
            var name = user.GetValueOrDefault("name")?.ToString() ?? "Customer";
            var shop = user.GetValueOrDefault("shop_name")?.ToString() ?? "";
            await db.AddMessageAsync(
                userId, "bot",
                $"Hi {name}! 👋 Welcome to Support Chat. Ask your doubt here — our Service Team will reply directly to your personal chat.",
                "delivered", "text", "", "", "", "", null, "", ""
            );
            await db.LogActivityAsync(userId, name, shop, "new_chat", name, "Started a new support chat");
        }
    }

    private static AuthIdentity? GetAuth(HttpContext ctx)
    {
        var u = ctx.User;
        if (u?.Identity?.IsAuthenticated != true) return null;
        var role = u.FindFirst("role")?.Value ?? u.FindFirst(ClaimTypes.Role)?.Value ?? "";
        if (string.IsNullOrEmpty(role)) return null;
        long? userId = long.TryParse(u.FindFirst("userId")?.Value, out var uid) ? uid : null;
        var email = u.FindFirst("email")?.Value ?? u.FindFirst(ClaimTypes.Email)?.Value ?? "";
        var name = u.FindFirst("name")?.Value ?? "";
        long? memberId = long.TryParse(u.FindFirst("memberId")?.Value, out var mid) ? mid : null;
        var isMasterAdmin = u.FindFirst("isMasterAdmin")?.Value == "true";
        var isMasterDev = u.FindFirst("isMasterDev")?.Value == "true";
        return new AuthIdentity(role, userId, email, name, memberId, isMasterAdmin, isMasterDev);
    }

    private static AuthIdentity? RequireRole(HttpContext ctx, params string[] roles)
    {
        var auth = GetAuth(ctx);
        if (auth == null) return null;
        if (roles.Length > 0 && !roles.Contains(auth.Role, StringComparer.OrdinalIgnoreCase))
            return null;
        return auth;
    }

    private static IResult UnauthorizedOrForbidden(HttpContext ctx) =>
        ctx.User?.Identity?.IsAuthenticated == true
            ? Results.Json(new { error = "Forbidden" }, statusCode: 403)
            : Results.Json(new { error = "Authentication required" }, statusCode: 401);

    private static bool IsMasterAdmin(HttpContext ctx)
    {
        var auth = GetAuth(ctx);
        return auth is { Role: "admin", IsMasterAdmin: true };
    }

    private static IResult ForbiddenMasterAdmin(HttpContext ctx) =>
        ctx.User?.Identity?.IsAuthenticated != true
            ? Results.Json(new { error = "Authentication required" }, statusCode: 401)
            : Results.Json(new { error = "Only Master Admin can add or remove team members." }, statusCode: 403);

    private static async Task<JsonElement?> ReadJsonBodyAsync(HttpContext ctx)
    {
        if (ctx.Request.ContentLength is 0) return null;
        try
        {
            return await JsonSerializer.DeserializeAsync<JsonElement>(ctx.Request.Body);
        }
        catch
        {
            return null;
        }
    }

    private static string GetString(JsonElement? el, string prop) =>
        el.HasValue && el.Value.ValueKind == JsonValueKind.Object && el.Value.TryGetProperty(prop, out var v)
            ? (v.ValueKind == JsonValueKind.String ? v.GetString() ?? "" : v.ValueKind == JsonValueKind.Null ? "" : v.ToString())
            : "";

    private static string? GetStringOrNull(JsonElement? el, string prop) =>
        el.HasValue && el.Value.ValueKind == JsonValueKind.Object && el.Value.TryGetProperty(prop, out var v) && v.ValueKind != JsonValueKind.Null
            ? (v.ValueKind == JsonValueKind.String ? v.GetString() : v.ToString())
            : null;

    private static long GetLong(JsonElement? el, string prop)
    {
        if (!el.HasValue || el.Value.ValueKind != JsonValueKind.Object || !el.Value.TryGetProperty(prop, out var v)) return 0;
        if (v.ValueKind == JsonValueKind.Number && v.TryGetInt64(out var n)) return n;
        if (v.ValueKind == JsonValueKind.String && long.TryParse(v.GetString(), out var p)) return p;
        return 0;
    }

    private static bool GetBool(JsonElement? el, string prop)
    {
        if (!el.HasValue || el.Value.ValueKind != JsonValueKind.Object || !el.Value.TryGetProperty(prop, out var v)) return false;
        return v.ValueKind == JsonValueKind.True || (v.ValueKind == JsonValueKind.String && bool.TryParse(v.GetString(), out var b) && b);
    }

    private static long ToLong(object? val) =>
        val is long l ? l : val is int i ? i : long.TryParse(val?.ToString(), out var p) ? p : 0;
}
