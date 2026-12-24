using System.Collections.Concurrent;
using System.Security.Claims;
using System.Text.Json;
using DikshiSupport.Net.Data;
using DikshiSupport.Net.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace DikshiSupport.Net.Hubs;

[Authorize]
public sealed class ChatHub : Hub
{
    private readonly ChatDb _db;
    private readonly PresenceTracker _presence;
    private readonly MailerService _mailer;
    private readonly PushService _push;
    private readonly AppConfig _config;
    private readonly IWebHostEnvironment _env;

    public ChatHub(
        ChatDb db,
        PresenceTracker presence,
        MailerService mailer,
        PushService push,
        AppConfig config,
        IWebHostEnvironment env)
    {
        _db = db;
        _presence = presence;
        _mailer = mailer;
        _push = push;
        _config = config;
        _env = env;
    }

    private AuthIdentity? GetIdentity()
    {
        if (_presence.Connections.TryGetValue(Context.ConnectionId, out var cached))
            return cached;

        var user = Context.User;
        if (user == null) return null;
        var role = user.FindFirst("role")?.Value ?? user.FindFirst(ClaimTypes.Role)?.Value ?? "";
        if (string.IsNullOrEmpty(role)) return null;

        long? userId = long.TryParse(user.FindFirst("userId")?.Value, out var uid) ? uid : null;
        var email = user.FindFirst("email")?.Value ?? user.FindFirst(ClaimTypes.Email)?.Value ?? "";
        var name = user.FindFirst("name")?.Value ?? "";
        long? memberId = long.TryParse(user.FindFirst("memberId")?.Value, out var mid) ? mid : null;
        var isMasterAdmin = user.FindFirst("isMasterAdmin")?.Value == "true";
        var isMasterDev = user.FindFirst("isMasterDev")?.Value == "true";

        return new AuthIdentity(role, userId, email, name, memberId, isMasterAdmin, isMasterDev);
    }

    private Task DispatchToGroup(string group, string eventName, object? data) =>
        Clients.Group(group).SendAsync("Dispatch", eventName, data);

    private Task DispatchToCaller(string eventName, object? data) =>
        Clients.Caller.SendAsync("Dispatch", eventName, data);

    private Task DispatchToAll(string eventName, object? data) =>
        Clients.All.SendAsync("Dispatch", eventName, data);

    private Task DispatchToClient(string connectionId, string eventName, object? data) =>
        Clients.Client(connectionId).SendAsync("Dispatch", eventName, data);

    public override async Task OnConnectedAsync()
    {
        var auth = GetIdentity();
        if (auth == null)
        {
            Context.Abort();
            return;
        }
        _presence.Connections[Context.ConnectionId] = auth;

        await Groups.AddToGroupAsync(Context.ConnectionId, "team:notifications");
        try
        {
            var items = await _db.GetTeamNotificationsAsync();
            await DispatchToCaller("team:notifications:history", items);
        }
        catch { }

        if (auth.Role == "user" && auth.UserId.HasValue)
        {
            var userId = auth.UserId.Value;
            var user = await _db.GetUserByIdAsync(userId);
            if (user == null)
            {
                Context.Abort();
                return;
            }

            await Groups.AddToGroupAsync(Context.ConnectionId, $"user:{userId}");
            var set = _presence.OnlineUsers.GetOrAdd(userId, _ => new ConcurrentDictionary<string, byte>());
            set[Context.ConnectionId] = 1;
            await _db.UpdateUserLastSeenAsync(userId);

            await DispatchToGroup("admins", "user:presence", new { userId, online = true });
            if (ToLong(user.GetValueOrDefault("escalated_to_dev")) == 1)
            {
                await DispatchToGroup("developers", "user:presence", new { userId, online = true });
            }
            await DispatchToCaller("admin:presence", new { online = _presence.AnyAdminOnline });
        }
        else if (auth.Role is "admin" or "support")
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, "admins");
            _presence.OnlineAdmins[Context.ConnectionId] = 1;
            await DispatchToAll("admin:presence", new { online = true });
        }
        else if (auth.Role == "developer")
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, "developers");
        }
        else if (auth.Role == "hardware")
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, "hardware");
        }

        if (auth.Role is "admin" or "support" or "developer" or "hardware")
        {
            var activeList = _presence.ActiveScreenShares.Select(kv => new
            {
                userId = kv.Key,
                messageId = kv.Value.MessageId,
                userName = kv.Value.UserName,
                shopName = kv.Value.ShopName,
            }).ToList();
            await DispatchToCaller("screenshare:active_list", activeList);
        }

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        if (_presence.Connections.TryRemove(Context.ConnectionId, out var auth))
        {
            if (auth.Role == "user" && auth.UserId.HasValue)
            {
                var userId = auth.UserId.Value;
                if (_presence.ActiveScreenShares.TryGetValue(userId, out var ss) && ss.ConnectionId == Context.ConnectionId)
                {
                    _presence.ActiveScreenShares.TryRemove(userId, out _);
                    await Clients.Groups("admins", "developers", "hardware")
                        .SendAsync("Dispatch", "screenshare:stopped", new { userId });
                }

                if (_presence.OnlineUsers.TryGetValue(userId, out var set))
                {
                    set.TryRemove(Context.ConnectionId, out _);
                    if (set.IsEmpty)
                    {
                        _presence.OnlineUsers.TryRemove(userId, out _);
                        await _db.UpdateUserLastSeenAsync(userId);
                        await DispatchToGroup("admins", "user:presence", new { userId, online = false });
                    }
                }
            }
            else if (auth.Role is "admin" or "support")
            {
                _presence.OnlineAdmins.TryRemove(Context.ConnectionId, out _);
                if (!_presence.AnyAdminOnline)
                {
                    await DispatchToAll("admin:presence", new { online = false });
                }
            }
        }
        await base.OnDisconnectedAsync(exception);
    }

    public async Task<object?> Emit(string eventName, JsonElement? payload)
    {
        var auth = GetIdentity();
        if (auth == null) return new { ok = false, error = "Unauthorized" };

        try
        {
            switch (eventName)
            {
                case "team:notification:create":
                    return await HandleTeamNotificationCreate(auth, payload);

                case "user:send_message":
                    if (auth.Role != "user" || !auth.UserId.HasValue)
                        return new { ok = false, error = "Unauthorized" };
                    return await HandleUserSendMessage(auth.UserId.Value, payload);

                case "user:typing":
                    if (auth.Role == "user" && auth.UserId.HasValue)
                    {
                        var isTyping = GetBool(payload, "isTyping");
                        await DispatchToGroup("admins", "user:typing", new { userId = auth.UserId.Value, isTyping });
                    }
                    return null;

                case "user:mark_read":
                    if (auth.Role == "user" && auth.UserId.HasValue)
                    {
                        var changed = await _db.MarkMessagesReadAsync(auth.UserId.Value, "user");
                        if (changed > 0)
                        {
                            await DispatchToGroup("admins", "messages:read_ack", new { userId = auth.UserId.Value, by = "user" });
                        }
                    }
                    return null;

                case "admin:send_message":
                    if (auth.Role is not ("admin" or "support"))
                        return new { ok = false, error = "Unauthorized" };
                    return await HandleAdminSendMessage(auth, payload);

                case "admin:typing":
                    if (auth.Role is "admin" or "support")
                    {
                        var uid = GetLong(payload, "userId");
                        if (uid > 0)
                        {
                            await DispatchToGroup($"user:{uid}", "admin:typing", new { isTyping = GetBool(payload, "isTyping") });
                        }
                    }
                    return null;

                case "admin:mark_read":
                    if (auth.Role is "admin" or "support")
                    {
                        var uid = GetLong(payload, "userId");
                        if (uid > 0)
                        {
                            var changed = await _db.MarkMessagesReadAsync(uid, "admin");
                            if (changed > 0)
                            {
                                await DispatchToGroup($"user:{uid}", "messages:read_ack", new { by = "admin" });
                            }
                        }
                    }
                    return null;

                case "dev:send_message":
                    if (auth.Role != "developer")
                        return new { ok = false, error = "Unauthorized" };
                    return await HandleSpecialistReply(auth, payload, isDev: true);

                case "hw:send_message":
                    if (auth.Role != "hardware")
                        return new { ok = false, error = "Unauthorized" };
                    return await HandleSpecialistReply(auth, payload, isDev: false);

                case "message:delete_everyone":
                    return await HandleDeleteMessageForEveryone(auth, payload);

                case "screenshare:start":
                    if (auth.Role == "user" && auth.UserId.HasValue)
                    {
                        await HandleScreenShareStart(auth.UserId.Value);
                    }
                    return null;

                case "screenshare:stop":
                    if (auth.Role == "user" && auth.UserId.HasValue)
                    {
                        var uid = auth.UserId.Value;
                        if (_presence.ActiveScreenShares.TryGetValue(uid, out var ss) && ss.ConnectionId == Context.ConnectionId)
                        {
                            _presence.ActiveScreenShares.TryRemove(uid, out _);
                            await Clients.Groups("admins", "developers", "hardware")
                                .SendAsync("Dispatch", "screenshare:stopped", new { userId = uid });
                        }
                    }
                    return null;

                case "screenshare:request":
                    if (auth.Role is "admin" or "support" or "developer" or "hardware")
                    {
                        var uid = GetLong(payload, "userId");
                        if (uid > 0)
                        {
                            await DispatchToGroup($"user:{uid}", "screenshare:request", new
                            {
                                viewerSocketId = Context.ConnectionId,
                                viewerName = !string.IsNullOrEmpty(auth.Name) ? auth.Name : auth.Role,
                            });
                        }
                    }
                    return null;

                case "screenshare:offer":
                    if (auth.Role == "user" && auth.UserId.HasValue)
                    {
                        var viewerId = GetString(payload, "viewerSocketId");
                        if (!string.IsNullOrEmpty(viewerId) && payload.HasValue && payload.Value.TryGetProperty("sdp", out var sdp))
                        {
                            await DispatchToClient(viewerId, "screenshare:offer", new { userId = auth.UserId.Value, sdp });
                        }
                    }
                    return null;

                case "screenshare:answer":
                    if (auth.Role is "admin" or "support" or "developer" or "hardware")
                    {
                        var uid = GetLong(payload, "userId");
                        if (uid > 0 && payload.HasValue && payload.Value.TryGetProperty("sdp", out var sdp))
                        {
                            await DispatchToGroup($"user:{uid}", "screenshare:answer", new { viewerSocketId = Context.ConnectionId, sdp });
                        }
                    }
                    return null;

                case "screenshare:ice":
                    if (payload.HasValue && payload.Value.TryGetProperty("candidate", out var candidate))
                    {
                        if (auth.Role == "user" && auth.UserId.HasValue)
                        {
                            var targetId = GetString(payload, "targetSocketId");
                            if (!string.IsNullOrEmpty(targetId))
                            {
                                await DispatchToClient(targetId, "screenshare:ice", new { userId = auth.UserId.Value, candidate });
                            }
                        }
                        else if (auth.Role is "admin" or "support" or "developer" or "hardware")
                        {
                            var uid = GetLong(payload, "userId");
                            if (uid > 0)
                            {
                                await DispatchToGroup($"user:{uid}", "screenshare:ice", new { viewerSocketId = Context.ConnectionId, candidate });
                            }
                        }
                    }
                    return null;

                default:
                    return new { ok = false, error = $"Unknown event: {eventName}" };
            }
        }
        catch (Exception ex)
        {
            return new { ok = false, error = ex.Message };
        }
    }

    private async Task<object> HandleTeamNotificationCreate(AuthIdentity auth, JsonElement? payload)
    {
        if (auth.Role == "user")
            return new { ok = false, error = "Customer accounts can only receive notifications." };

        var title = Truncate(GetString(payload, "title").Trim(), 80);
        var message = Truncate(GetString(payload, "message").Trim(), 400);
        var fileUrl = GetString(payload, "file_url").Trim();
        var fileName = Truncate(GetString(payload, "file_name").Trim(), 180);
        var fileMime = Truncate(GetString(payload, "file_mime").Trim(), 120);

        if (string.IsNullOrEmpty(title) || string.IsNullOrEmpty(message))
            return new { ok = false, error = "Notification title and message are required." };

        var senderName = !string.IsNullOrEmpty(auth.Name) ? auth.Name : (auth.Role == "admin" ? "Admin" : "Team");
        var saved = await _db.CreateTeamNotificationAsync(
            title, message, senderName, auth.Role,
            fileUrl,
            !string.IsNullOrEmpty(fileUrl) ? (!string.IsNullOrEmpty(fileName) ? fileName : "Attached file") : "",
            !string.IsNullOrEmpty(fileUrl) ? fileMime : ""
        );

        var notification = new
        {
            id = saved.GetValueOrDefault("id"),
            title = saved.GetValueOrDefault("title"),
            message = saved.GetValueOrDefault("message"),
            senderName = saved.GetValueOrDefault("sender_name"),
            senderRole = saved.GetValueOrDefault("sender_role"),
            createdAt = saved.GetValueOrDefault("created_at"),
            fileUrl = saved.GetValueOrDefault("file_url") ?? "",
            fileName = saved.GetValueOrDefault("file_name") ?? "",
            fileMime = saved.GetValueOrDefault("file_mime") ?? "",
        };

        await DispatchToGroup("team:notifications", "team:notification", notification);
        return new { ok = true, notification };
    }

    private async Task<object> HandleUserSendMessage(long userId, JsonElement? payload)
    {
        var user = await _db.GetUserByIdAsync(userId);
        if (user == null) return new { ok = false, error = "User not found" };

        var body = GetString(payload, "body").Trim();
        var att = ParseAttachment(payload);
        var reply = ParseReplyTo(payload);

        if (string.IsNullOrEmpty(body) && att == null)
            return new { ok = false, error = "Empty message" };

        var status = _presence.AnyAdminOnline ? "delivered" : "sent";
        var message = await _db.AddMessageAsync(
            userId, "user", body, status,
            att?.MsgType ?? "text", att?.FileUrl ?? "", att?.FileName ?? "", att?.FileMime ?? "",
            "", reply?.Id, reply?.Sender, reply?.Body
        );
        await _db.UpdateUserLastSeenAsync(userId);
        var (reopened, reopenedUser) = await _db.ReopenResolvedConversationIfNeededAsync(userId);
        var latestUser = reopenedUser ?? await _db.GetUserByIdAsync(userId) ?? user;

        await EmitUserMessageToStaff(latestUser, message);
        if (reopened)
        {
            await DispatchToGroup("admins", "admin:conversation_status", new { userId, chatStatus = "pending" });
            await DispatchToGroup("admins", "admin:conversation_assigned", new { userId, assignedTo = "" });
        }

        var custName = latestUser.GetValueOrDefault("name")?.ToString() ?? "Customer";
        var shopName = latestUser.GetValueOrDefault("shop_name")?.ToString() ?? "";
        _ = _push.SendAsync("admin", null, new
        {
            title = string.IsNullOrEmpty(shopName) ? custName : $"{custName} ({shopName})",
            body = !string.IsNullOrEmpty(body) ? body : (att?.FileName ?? "New message"),
            url = "/admin",
            tag = $"dikshi-user-{userId}",
        });

        return new { ok = true, message };
    }

    private async Task<object> HandleAdminSendMessage(AuthIdentity auth, JsonElement? payload)
    {
        var userId = GetLong(payload, "userId");
        var body = GetString(payload, "body").Trim();
        var att = ParseAttachment(payload);
        var reply = ParseReplyTo(payload);

        if (userId <= 0 || (string.IsNullOrEmpty(body) && att == null))
            return new { ok = false, error = "Target userId and message or attachment are required" };

        var targetUser = await _db.GetUserByIdAsync(userId);
        if (targetUser == null)
            return new { ok = false, error = "Target user not found" };

        var userOnline = _presence.IsUserOnline(userId);
        var status = userOnline ? "delivered" : "sent";
        var senderName = auth.Role == "support"
            ? (!string.IsNullOrEmpty(auth.Name) ? auth.Name : "Support Team")
            : "Admin";

        var message = await _db.AddMessageAsync(
            userId, "admin", body, status,
            att?.MsgType ?? "text", att?.FileUrl ?? "", att?.FileName ?? "", att?.FileMime ?? "",
            senderName, reply?.Id, reply?.Sender, reply?.Body
        );

        var customerRoleLabel = auth.Role == "support" ? "Support Team" : "Admin";
        var customerMessage = new Dictionary<string, object?>(message) { ["sender_name"] = customerRoleLabel };

        await DispatchToGroup($"user:{userId}", "chat:new_message", customerMessage);
        await DispatchToGroup("admins", "admin:message_sent", new { userId, message });
        if (ToLong(targetUser.GetValueOrDefault("escalated_to_dev")) == 1)
            await DispatchToGroup("developers", "dev:message_sent", new { userId, message });
        if (ToLong(targetUser.GetValueOrDefault("escalated_to_hw")) == 1)
            await DispatchToGroup("hardware", "hw:message_sent", new { userId, message });
        await DispatchToGroup("admins", "admin:team_members_updated", new { members = await _db.GetTeamMembersAsync() });

        var preview = !string.IsNullOrEmpty(body) ? body : $"[{att?.MsgType ?? "file"}] {att?.FileName ?? ""}".Trim();
        await _db.LogActivityAsync(
            userId,
            targetUser.GetValueOrDefault("name")?.ToString() ?? "",
            targetUser.GetValueOrDefault("shop_name")?.ToString() ?? "",
            "replied",
            senderName,
            $"Replied: \"{Truncate(preview, 70)}{(preview.Length > 70 ? "..." : "")}\""
        );

        _ = _push.SendAsync("user", userId, new
        {
            title = "Dikshi Support Team",
            body = !string.IsNullOrEmpty(preview) ? preview : "New reply from Support Team",
            url = "/chat",
            tag = "dikshi-support-reply",
        });

        if (!userOnline)
        {
            var email = targetUser.GetValueOrDefault("email")?.ToString() ?? "";
            var name = targetUser.GetValueOrDefault("name")?.ToString() ?? "";
            _ = _mailer.SendReplyNotificationAsync(email, name, preview);
        }

        return new { ok = true, message };
    }

    private async Task<object> HandleSpecialistReply(AuthIdentity auth, JsonElement? payload, bool isDev)
    {
        var userId = GetLong(payload, "userId");
        var body = GetString(payload, "body").Trim();
        var att = ParseAttachment(payload);
        var reply = ParseReplyTo(payload);

        if (userId <= 0 || (string.IsNullOrEmpty(body) && att == null))
            return new { ok = false, error = "Target userId and message or attachment are required" };

        var targetUser = await _db.GetUserByIdAsync(userId);
        if (targetUser == null)
            return new { ok = false, error = "Target user not found" };

        var status = _presence.IsUserOnline(userId) ? "delivered" : "sent";
        var senderName = isDev
            ? (!auth.IsMasterDev && !string.IsNullOrEmpty(auth.Name)
                ? auth.Name
                : (targetUser.GetValueOrDefault("assigned_dev")?.ToString() is { Length: > 0 } ad ? ad : _config.DeveloperName))
            : (!string.IsNullOrEmpty(auth.Name)
                ? auth.Name
                : (targetUser.GetValueOrDefault("assigned_hw")?.ToString() is { Length: > 0 } ah ? ah : "Hardware Team"));

        var message = await _db.AddMessageAsync(
            userId, "admin", body, status,
            att?.MsgType ?? "text", att?.FileUrl ?? "", att?.FileName ?? "", att?.FileMime ?? "",
            senderName, reply?.Id, reply?.Sender, reply?.Body
        );

        var customerMessage = new Dictionary<string, object?>(message) { ["sender_name"] = isDev ? "Tech Support" : "Field Service" };
        await DispatchToGroup($"user:{userId}", "chat:new_message", customerMessage);
        await DispatchToGroup("admins", "admin:message_sent", new { userId, message });

        if (isDev)
        {
            await DispatchToGroup("developers", "dev:message_sent", new { userId, message });
            if (ToLong(targetUser.GetValueOrDefault("escalated_to_hw")) == 1)
                await DispatchToGroup("hardware", "hw:message_sent", new { userId, message });
            await DispatchToGroup("developers", "dev:members_updated", new { members = await _db.GetDeveloperMembersAsync() });
        }
        else
        {
            await DispatchToGroup("hardware", "hw:message_sent", new { userId, message });
            if (ToLong(targetUser.GetValueOrDefault("escalated_to_dev")) == 1)
                await DispatchToGroup("developers", "dev:message_sent", new { userId, message });
        }

        var preview = !string.IsNullOrEmpty(body) ? body : $"[{att?.MsgType ?? "file"}] {att?.FileName ?? ""}".Trim();
        await _db.LogActivityAsync(
            userId,
            targetUser.GetValueOrDefault("name")?.ToString() ?? "",
            targetUser.GetValueOrDefault("shop_name")?.ToString() ?? "",
            "replied",
            senderName,
            $"{(isDev ? "Replied" : "Hardware/Field Replied")}: \"{Truncate(preview, 70)}{(preview.Length > 70 ? "..." : "")}\""
        );

        _ = _push.SendAsync("user", userId, new
        {
            title = isDev ? "Dikshi Tech Support" : "Dikshi Hardware & Field Support",
            body = !string.IsNullOrEmpty(preview) ? preview : (isDev ? "New reply from Tech Support" : "New reply from Hardware & Field Team"),
            url = "/chat",
            tag = "dikshi-support-reply",
        });

        return new { ok = true, message };
    }

    private async Task<object> HandleDeleteMessageForEveryone(AuthIdentity auth, JsonElement? payload)
    {
        var messageId = GetLong(payload, "messageId");
        var actorRole = auth.Role == "user" ? "user" : "admin";
        var (ok, error, msg, oldFileUrl) = await _db.DeleteMessageForEveryoneAsync(messageId, actorRole, auth.UserId);
        if (!ok || msg == null)
            return new { ok = false, error = error ?? "Delete failed" };

        if (!string.IsNullOrEmpty(oldFileUrl) && oldFileUrl.StartsWith("/uploads/", StringComparison.OrdinalIgnoreCase))
        {
            var fileName = Path.GetFileName(oldFileUrl);
            await _db.DeleteUploadedFileAsync(fileName);
            var diskPath = Path.Combine(_env.ContentRootPath, "uploads", fileName);
            try { if (File.Exists(diskPath)) File.Delete(diskPath); } catch { }
        }

        var uid = ToLong(msg.GetValueOrDefault("user_id"));
        await DispatchToGroup($"user:{uid}", "message:deleted", msg);
        await DispatchToGroup("admins", "message:deleted", msg);
        return new { ok = true, message = msg };
    }

    private async Task HandleScreenShareStart(long userId)
    {
        var user = await _db.GetUserByIdAsync(userId);
        if (user == null) return;
        var status = _presence.AnyAdminOnline ? "delivered" : "sent";
        var message = await _db.AddMessageAsync(
            userId, "user", "Started live screen sharing", status,
            "screenshare", "", "screenshare", "", "", null, "", ""
        );
        await _db.UpdateUserLastSeenAsync(userId);
        var userName = user.GetValueOrDefault("name")?.ToString() ?? "Customer";
        var shopName = user.GetValueOrDefault("shop_name")?.ToString() ?? "";

        _presence.ActiveScreenShares[userId] = new ScreenShareInfo(
            Context.ConnectionId,
            ToLong(message.GetValueOrDefault("id")),
            userName,
            shopName
        );

        await Clients.Groups("admins", "developers", "hardware").SendAsync("Dispatch", "screenshare:started", new
        {
            userId,
            messageId = message.GetValueOrDefault("id"),
            userName,
            shopName,
        });
        await EmitUserMessageToStaff(user, message);
    }

    private async Task EmitUserMessageToStaff(Dictionary<string, object?> latestUser, Dictionary<string, object?> message)
    {
        var userId = ToLong(latestUser.GetValueOrDefault("id"));
        await DispatchToGroup($"user:{userId}", "chat:new_message", message);
        await DispatchToGroup("admins", "admin:new_user_message", new
        {
            user = new
            {
                id = userId,
                email = latestUser.GetValueOrDefault("email") ?? "",
                name = latestUser.GetValueOrDefault("name") ?? "",
                phone = latestUser.GetValueOrDefault("phone") ?? "",
                shop_name = latestUser.GetValueOrDefault("shop_name") ?? "",
                assigned_to = latestUser.GetValueOrDefault("assigned_to") ?? "",
                chat_status = latestUser.GetValueOrDefault("chat_status") ?? "open",
                avatar_url = latestUser.GetValueOrDefault("avatar_url") ?? "",
                location = latestUser.GetValueOrDefault("location") ?? "",
                online = true,
            },
            message,
        });
        if (ToLong(latestUser.GetValueOrDefault("escalated_to_dev")) == 1)
            await DispatchToGroup("developers", "dev:new_user_message", new { userId, message });
        if (ToLong(latestUser.GetValueOrDefault("escalated_to_hw")) == 1)
            await DispatchToGroup("hardware", "hw:new_user_message", new { userId, message });
    }

    private sealed record ParsedAttachment(string MsgType, string FileUrl, string FileName, string FileMime);
    private sealed record ParsedReply(long? Id, string Sender, string Body);

    private static ParsedAttachment? ParseAttachment(JsonElement? payload)
    {
        var fileUrl = GetString(payload, "file_url");
        var msgType = GetString(payload, "msg_type");
        if (!string.IsNullOrEmpty(fileUrl))
        {
            return new ParsedAttachment(
                !string.IsNullOrEmpty(msgType) ? msgType : "file",
                fileUrl,
                GetString(payload, "file_name") is { Length: > 0 } fn ? fn : "file",
                GetString(payload, "file_mime")
            );
        }
        if (msgType is "request" or "feedback_request" or "location_request" or "location")
        {
            return new ParsedAttachment(
                msgType,
                "",
                GetString(payload, "file_name") is { Length: > 0 } fn ? fn : msgType,
                ""
            );
        }
        return null;
    }

    private static ParsedReply? ParseReplyTo(JsonElement? payload)
    {
        if (!payload.HasValue || payload.Value.ValueKind != JsonValueKind.Object) return null;
        if (!payload.Value.TryGetProperty("reply_to", out var reply) || reply.ValueKind != JsonValueKind.Object) return null;
        var body = GetString(reply, "body");
        if (string.IsNullOrEmpty(body)) return null;
        var id = GetLong(reply, "id");
        return new ParsedReply(id > 0 ? id : null, Truncate(GetString(reply, "sender"), 120), Truncate(body, 500));
    }

    private static string GetString(JsonElement? el, string prop) =>
        el.HasValue && el.Value.ValueKind == JsonValueKind.Object && el.Value.TryGetProperty(prop, out var v)
            ? (v.ValueKind == JsonValueKind.String ? v.GetString() ?? "" : v.ValueKind == JsonValueKind.Null ? "" : v.ToString())
            : "";

    private static long GetLong(JsonElement? el, string prop)
    {
        if (!el.HasValue || el.Value.ValueKind != JsonValueKind.Object || !el.Value.TryGetProperty(prop, out var v))
            return 0;
        if (v.ValueKind == JsonValueKind.Number && v.TryGetInt64(out var n)) return n;
        if (v.ValueKind == JsonValueKind.String && long.TryParse(v.GetString(), out var p)) return p;
        return 0;
    }

    private static bool GetBool(JsonElement? el, string prop)
    {
        if (!el.HasValue || el.Value.ValueKind != JsonValueKind.Object || !el.Value.TryGetProperty(prop, out var v))
            return false;
        return v.ValueKind == JsonValueKind.True || (v.ValueKind == JsonValueKind.String && bool.TryParse(v.GetString(), out var b) && b);
    }

    private static long ToLong(object? val) =>
        val is long l ? l : val is int i ? i : long.TryParse(val?.ToString(), out var p) ? p : 0;

    private static string Truncate(string s, int max) =>
        s.Length <= max ? s : s[..max];
}
