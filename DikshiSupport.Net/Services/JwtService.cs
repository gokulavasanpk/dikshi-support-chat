using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.IdentityModel.Tokens;

namespace DikshiSupport.Net.Services;

public sealed record AuthIdentity(
    string Role,
    long? UserId,
    string Email,
    string Name,
    long? MemberId,
    bool IsMasterAdmin,
    bool IsMasterDev
);

public sealed class JwtService
{
    private readonly AppConfig _config;
    private readonly JwtSecurityTokenHandler _handler = new() { MapInboundClaims = false };

    public JwtService(AppConfig config)
    {
        _config = config;
    }

    public string SignUserToken(long userId, string email) =>
        CreateToken([
            new Claim("role", "user"),
            new Claim("userId", userId.ToString()),
            new Claim("email", email),
        ]);

    public string SignStaffToken(string role, string email, string name, long? memberId = null, bool isMasterAdmin = false, bool isMasterDev = false)
    {
        var claims = new List<Claim>
        {
            new("role", role),
            new("email", email),
            new("name", name),
        };
        if (memberId.HasValue) claims.Add(new Claim("memberId", memberId.Value.ToString()));
        if (isMasterAdmin) claims.Add(new Claim("isMasterAdmin", "true"));
        if (isMasterDev) claims.Add(new Claim("isMasterDev", "true"));
        return CreateToken(claims);
    }

    private string CreateToken(IEnumerable<Claim> claims)
    {
        var creds = new SigningCredentials(_config.SigningKey, SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            claims: claims,
            expires: DateTime.UtcNow.AddDays(30),
            signingCredentials: creds
        );
        return _handler.WriteToken(token);
    }

    public AuthIdentity? ValidateToken(string? token)
    {
        if (string.IsNullOrWhiteSpace(token)) return null;
        try
        {
            var principal = _handler.ValidateToken(token, new TokenValidationParameters
            {
                ValidateIssuer = false,
                ValidateAudience = false,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = _config.SigningKey,
                ClockSkew = TimeSpan.FromMinutes(2),
            }, out _);

            var role = principal.FindFirst("role")?.Value ?? "";
            if (string.IsNullOrEmpty(role)) return null;
            long? uid = long.TryParse(principal.FindFirst("userId")?.Value, out var u) ? u : null;
            long? mid = long.TryParse(principal.FindFirst("memberId")?.Value, out var m) ? m : null;
            return new AuthIdentity(
                role,
                uid,
                principal.FindFirst("email")?.Value ?? "",
                principal.FindFirst("name")?.Value ?? "",
                mid,
                string.Equals(principal.FindFirst("isMasterAdmin")?.Value, "true", StringComparison.OrdinalIgnoreCase),
                string.Equals(principal.FindFirst("isMasterDev")?.Value, "true", StringComparison.OrdinalIgnoreCase)
            );
        }
        catch
        {
            return null;
        }
    }
}
