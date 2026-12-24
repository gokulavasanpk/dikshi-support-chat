using System.Text;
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
        LoadDotEnvIfExists(Path.Combine(contentRoot, ".env"));
        LoadDotEnvIfExists(Path.Combine(Directory.GetParent(contentRoot)?.FullName ?? contentRoot, ".env"));

        string Env(string key, string fallback = "") =>
            Environment.GetEnvironmentVariable(key) ?? configuration[key] ?? fallback;

        Port = int.TryParse(Env("PORT", "3000"), out var p) ? p : 3000;
        JwtSecret = Env("JWT_SECRET", "dev-insecure-secret-change-in-env");
        AdminEmail = Env("ADMIN_EMAIL", "admin@support.local").Trim().ToLowerInvariant();
        AdminPassword = Env("ADMIN_PASSWORD", "admin123");
        AdminName = Env("ADMIN_NAME", "Support Team");
        DeveloperName = Env("DEVELOPER_NAME", "Tech Support");
        InstantEmailLogin = string.Equals(Env("INSTANT_EMAIL_LOGIN", "false"), "true", StringComparison.OrdinalIgnoreCase);
        SmtpHost = Env("SMTP_HOST").Trim();
        SmtpPort = int.TryParse(Env("SMTP_PORT", "587"), out var sp) ? sp : 587;
        SmtpSecure = string.Equals(Env("SMTP_SECURE", "false"), "true", StringComparison.OrdinalIgnoreCase);
        SmtpUser = Env("SMTP_USER").Trim();
        SmtpPass = Env("SMTP_PASS");
        SmtpFrom = string.IsNullOrWhiteSpace(Env("SMTP_FROM")) ? (string.IsNullOrWhiteSpace(SmtpUser) ? "no-reply@support.local" : SmtpUser) : Env("SMTP_FROM");
        PublicBaseUrl = Env("PUBLIC_BASE_URL").Trim();
        DefaultSheetWebhook = Env(
            "GOOGLE_SHEET_WEBHOOK_URL",
            "https://script.google.com/macros/s/AKfycbyR3FAbw4eTeayYwGd3Ad9_aKwbfzF8ILJhCbpcLjzVna_Iivymcxc7GQMXH-gruomf/exec"
        ).Trim();

        var connStr = Env("MSSQL_CONNECTION_STRING").Trim();
        if (string.IsNullOrEmpty(connStr))
        {
            var server = Env("MSSQL_SERVER", "app.dikshitech.com").Trim();
            var port = Env("MSSQL_PORT", "1433").Trim();
            var db = Env("MSSQL_DATABASE", "dikshi_chat").Trim();
            var user = Env("MSSQL_USER", "sa").Trim();
            var pass = Env("MSSQL_PASSWORD");
            var encrypt = !string.Equals(Env("MSSQL_ENCRYPT", "false"), "false", StringComparison.OrdinalIgnoreCase);
            var trust = !string.Equals(Env("MSSQL_TRUST_SERVER_CERTIFICATE", "true"), "false", StringComparison.OrdinalIgnoreCase);
            connStr = $"Server={server},{port};Database={db};User Id={user};Password={pass};Encrypt={encrypt};TrustServerCertificate={trust};";
        }
        ConnectionString = connStr;
        SigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(JwtSecret.PadRight(32, '_')));
    }

    private static void LoadDotEnvIfExists(string path)
    {
        if (!File.Exists(path)) return;
        foreach (var raw in File.ReadAllLines(path))
        {
            var line = raw.Trim();
            if (string.IsNullOrEmpty(line) || line.StartsWith('#')) continue;
            var eq = line.IndexOf('=');
            if (eq <= 0) continue;
            var key = line[..eq].Trim();
            var val = line[(eq + 1)..].Trim().Trim('"').Trim('\'');
            if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable(key)))
            {
                Environment.SetEnvironmentVariable(key, val);
            }
        }
    }
}
