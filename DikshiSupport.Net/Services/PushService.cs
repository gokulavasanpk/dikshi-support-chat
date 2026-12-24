using System.Text.Json;
using DikshiSupport.Net.Data;
using WebPush;

namespace DikshiSupport.Net.Services;

public sealed class PushService
{
    private readonly ChatDb _db;
    private readonly AppConfig _config;
    private string _publicKey = "";
    private string _privateKey = "";

    public PushService(ChatDb db, AppConfig config)
    {
        _db = db;
        _config = config;
    }

    public async Task<string> GetPublicKeyAsync()
    {
        if (!string.IsNullOrEmpty(_publicKey)) return _publicKey;
        var keys = await _db.GetOrCreateVapidKeysAsync(() =>
        {
            var vapid = VapidHelper.GenerateVapidKeys();
            return (vapid.PublicKey, vapid.PrivateKey);
        });
        _publicKey = keys.GetValueOrDefault("publicKey")?.ToString() ?? "";
        _privateKey = keys.GetValueOrDefault("privateKey")?.ToString() ?? "";
        return _publicKey;
    }

    public async Task SendAsync(string role, long? userId, object payload)
    {
        try
        {
            var pub = await GetPublicKeyAsync();
            if (string.IsNullOrEmpty(pub) || string.IsNullOrEmpty(_privateKey)) return;
            var subs = await _db.GetPushSubscriptionsAsync(role, userId);
            if (subs.Count == 0) return;

            var client = new WebPushClient();
            var vapid = new VapidDetails($"mailto:{_config.AdminEmail}", pub, _privateKey);
            var json = JsonSerializer.Serialize(payload);

            foreach (var subJson in subs)
            {
                try
                {
                    using var doc = JsonDocument.Parse(subJson);
                    var endpoint = doc.RootElement.GetProperty("endpoint").GetString() ?? "";
                    var p256dh = doc.RootElement.GetProperty("keys").GetProperty("p256dh").GetString() ?? "";
                    var auth = doc.RootElement.GetProperty("keys").GetProperty("auth").GetString() ?? "";
                    var pushSub = new PushSubscription(endpoint, p256dh, auth);
                    await client.SendNotificationAsync(pushSub, json, vapid);
                }
                catch (WebPushException wex) when ((int)wex.StatusCode is 404 or 410)
                {
                    using var doc = JsonDocument.Parse(subJson);
                    var ep = doc.RootElement.TryGetProperty("endpoint", out var epEl) ? epEl.GetString() : null;
                    if (!string.IsNullOrEmpty(ep)) await _db.DeletePushSubscriptionByEndpointAsync(ep);
                }
                catch { }
            }
        }
        catch { }
    }
}
