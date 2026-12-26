using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace DikshiSupport.Net.Services;

public sealed class MailerService
{
    private readonly AppConfig _config;
    private readonly ILogger<MailerService> _logger;

    public MailerService(AppConfig config, ILogger<MailerService> logger)
    {
        _config = config;
        _logger = logger;
    }

    public bool IsSmtpConfigured =>
        !string.IsNullOrWhiteSpace(_config.SmtpHost) &&
        !string.IsNullOrWhiteSpace(_config.SmtpUser) &&
        !string.IsNullOrWhiteSpace(_config.SmtpPass);

    public async Task<bool> SendOtpEmailAsync(string toEmail, string name, string code)
    {
        if (!IsSmtpConfigured)
        {
            _logger.LogInformation("[DEMO OTP] To: {Email} | Code: {Code}", toEmail, code);
            return false;
        }
        await SendAsync(
            toEmail,
            $"Your Support Chat Login Code: {code}",
            $"Hi {name},\n\nYour 6-digit login code is: {code}\n\nThis code expires in 10 minutes.\n\n— Support Team"
        );
        return true;
    }

    public async Task<bool> SendReplyNotificationAsync(string toEmail, string userName, string messageBody)
    {
        if (!IsSmtpConfigured) return false;
        var chatUrl = string.IsNullOrWhiteSpace(_config.PublicBaseUrl) ? "" : $"{_config.PublicBaseUrl.TrimEnd('/')}/chat";
        var linkLine = string.IsNullOrEmpty(chatUrl) ? "" : $"\n\nOpen chat: {chatUrl}";
        await SendAsync(
            toEmail,
            "New reply from Support Team",
            $"Hi {userName},\n\nSupport Team replied:\n\"{messageBody}\"{linkLine}\n\n— Support Team"
        );
        return true;
    }

    private async Task SendAsync(string toEmail, string subject, string textBody)
    {
        try
        {
            var msg = new MimeMessage();
            msg.From.Add(MailboxAddress.Parse(_config.SmtpFrom));
            msg.To.Add(MailboxAddress.Parse(toEmail));
            msg.Subject = subject;
            msg.Body = new TextPart("plain") { Text = textBody };

            using var client = new SmtpClient();
            var socketOption = _config.SmtpSecure ? SecureSocketOptions.SslOnConnect : SecureSocketOptions.StartTlsWhenAvailable;
            await client.ConnectAsync(_config.SmtpHost, _config.SmtpPort, socketOption);
            await client.AuthenticateAsync(_config.SmtpUser, _config.SmtpPass);
            await client.SendAsync(msg, CancellationToken.None);
            await client.DisconnectAsync(true);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "SMTP send failed for {Email}", toEmail);
        }
    }
}
