using System.Text;
using DikshiSupport.Net.DBCONNECTION;
using Microsoft.IdentityModel.Tokens;

namespace DikshiSupport.Net.Services;

public sealed class AppConfig
{
    public int Port { get; }
    public string JwtSecret { get; }
    public string AdminEmail { get; }
    public string AdminPassword { get; }
    public string AdminName { get; }
    public string DeveloperName { get; }
    public bool InstantEmailLogin { get; }
    public string SmtpHost { get; }
    public int SmtpPort { get; }
    public bool SmtpSecure { get; }
    public string SmtpUser { get; }
    public string SmtpPass { get; }
    public string SmtpFrom { get; }
    public string PublicBaseUrl { get; }
    public string DefaultSheetWebhook { get; }
    public string ConnectionString { get; }
    public SymmetricSecurityKey SigningKey { get; }

    public AppConfig(IConfiguration configuration, string contentRoot)
    {
        string GetSetting(string key, string fallback = "") =>
            Environment.GetEnvironmentVariable(key) ?? configuration[key] ?? fallback;

        Port = int.TryParse(GetSetting("PORT", "3000"), out var p) ? p : 3000;
        JwtSecret = GetSetting("JWT_SECRET", "393c3c389b994d49493d0afa61f8ca1e13e3ab2c33fe1ebe");
        AdminEmail = GetSetting("ADMIN_EMAIL", "gokulavasanpk.dikshi@gmail.com").Trim().ToLowerInvariant();
        AdminPassword = GetSetting("ADMIN_PASSWORD", "Dikshi@2A7F85");
        AdminName = GetSetting("ADMIN_NAME", "Support Team");
        DeveloperName = GetSetting("DEVELOPER_NAME", "Tech Support");
        InstantEmailLogin = string.Equals(GetSetting("INSTANT_EMAIL_LOGIN", "false"), "true", StringComparison.OrdinalIgnoreCase);
        SmtpHost = GetSetting("SMTP_HOST", "smtp.gmail.com").Trim();
        SmtpPort = int.TryParse(GetSetting("SMTP_PORT", "587"), out var sp) ? sp : 587;
        SmtpSecure = string.Equals(GetSetting("SMTP_SECURE", "false"), "true", StringComparison.OrdinalIgnoreCase);
        SmtpUser = GetSetting("SMTP_USER", "gokulavasanpk.dikshi@gmail.com").Trim();
        SmtpPass = GetSetting("SMTP_PASS", "gkhaomrhrpmvrrix");
        SmtpFrom = string.IsNullOrWhiteSpace(GetSetting("SMTP_FROM"))
            ? "Dikshi Support <gokulavasanpk.dikshi@gmail.com>"
            : GetSetting("SMTP_FROM");
        PublicBaseUrl = GetSetting("PUBLIC_BASE_URL").Trim();
        DefaultSheetWebhook = GetSetting(
            "GOOGLE_SHEET_WEBHOOK_URL",
            "https://script.google.com/macros/s/AKfycbyR3FAbw4eTeayYwGd3Ad9_aKwbfzF8ILJhCbpcLjzVna_Iivymcxc7GQMXH-gruomf/exec"
        ).Trim();

        ConnectionString = DBHELPER.GetConnectionString(configuration);
        SigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(JwtSecret.PadRight(32, '_')));
    }
}
