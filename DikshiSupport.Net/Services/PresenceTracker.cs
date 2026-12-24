using System.Collections.Concurrent;

namespace DikshiSupport.Net.Services;

public sealed record ScreenShareInfo(string ConnectionId, long MessageId, string UserName, string ShopName);

public sealed class PresenceTracker
{
    public ConcurrentDictionary<long, ConcurrentDictionary<string, byte>> OnlineUsers { get; } = new();
    public ConcurrentDictionary<string, byte> OnlineAdmins { get; } = new();
    public ConcurrentDictionary<long, ScreenShareInfo> ActiveScreenShares { get; } = new();
    public ConcurrentDictionary<string, AuthIdentity> Connections { get; } = new();

    public bool IsUserOnline(long userId) =>
        OnlineUsers.TryGetValue(userId, out var set) && !set.IsEmpty;

    public bool AnyAdminOnline => !OnlineAdmins.IsEmpty;
}
