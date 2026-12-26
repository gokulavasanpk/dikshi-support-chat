using Microsoft.Data.SqlClient;

namespace DikshiSupport.Net.DBCONNECTION;

public static class DBHELPER
{
    public const string DefaultServer = "app.dikshitech.com";
    public const string DefaultPort = "1433";
    public const string DefaultDatabase = "dikshi_chat";
    public const string DefaultUser = "sa";
    public const string DefaultPassword = "Varsha@123#$";
    public const bool DefaultEncrypt = false;
    public const bool DefaultTrustServerCertificate = true;

    public static string GetConnectionString(IConfiguration? configuration = null)
    {
        var explicitConn =
            Environment.GetEnvironmentVariable("MSSQL_CONNECTION_STRING")?.Trim()
            ?? configuration?.GetConnectionString("DefaultConnection")?.Trim()
            ?? configuration?["MSSQL_CONNECTION_STRING"]?.Trim();

        if (!string.IsNullOrEmpty(explicitConn))
            return explicitConn;

        var server = (Environment.GetEnvironmentVariable("MSSQL_SERVER") ?? configuration?["MSSQL_SERVER"] ?? DefaultServer).Trim();
        var port = (Environment.GetEnvironmentVariable("MSSQL_PORT") ?? configuration?["MSSQL_PORT"] ?? DefaultPort).Trim();
        var db = (Environment.GetEnvironmentVariable("MSSQL_DATABASE") ?? configuration?["MSSQL_DATABASE"] ?? DefaultDatabase).Trim();
        var user = (Environment.GetEnvironmentVariable("MSSQL_USER") ?? configuration?["MSSQL_USER"] ?? DefaultUser).Trim();
        var pass = Environment.GetEnvironmentVariable("MSSQL_PASSWORD") ?? configuration?["MSSQL_PASSWORD"] ?? DefaultPassword;

        var encryptRaw = Environment.GetEnvironmentVariable("MSSQL_ENCRYPT") ?? configuration?["MSSQL_ENCRYPT"];
        var encrypt = string.IsNullOrWhiteSpace(encryptRaw)
            ? DefaultEncrypt
            : !string.Equals(encryptRaw, "false", StringComparison.OrdinalIgnoreCase);

        var trustRaw = Environment.GetEnvironmentVariable("MSSQL_TRUST_SERVER_CERTIFICATE") ?? configuration?["MSSQL_TRUST_SERVER_CERTIFICATE"];
        var trust = string.IsNullOrWhiteSpace(trustRaw)
            ? DefaultTrustServerCertificate
            : !string.Equals(trustRaw, "false", StringComparison.OrdinalIgnoreCase);

        return $"Server={server},{port};Database={db};User Id={user};Password={pass};Encrypt={encrypt};TrustServerCertificate={trust};";
    }

    public static SqlConnection CreateConnection(string? connectionString = null) =>
        new(string.IsNullOrWhiteSpace(connectionString) ? GetConnectionString() : connectionString);
}
