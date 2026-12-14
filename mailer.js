const nodemailer = require('nodemailer');

function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function createTransporter() {
  if (!isSmtpConfigured()) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function sendOtpEmail(toEmail, code, name) {
  const transporter = createTransporter();
  if (!transporter) {
    console.log(`[DEV EMAIL OTP] To: ${toEmail} | Name: ${name} | Code: ${code}`);
    return { sentViaSmtp: false, demoCode: code };
  }

  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  await transporter.sendMail({
    from,
    to: toEmail,
    subject: `Your Support Chat Verification Code: ${code}`,
    text: `Hi ${name || 'there'},\n\nYour 6-digit verification code for Support Chat is: ${code}\nThis code expires in 10 minutes.\n`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #075e54; margin-top: 0;">Support Chat Verification</h2>
        <p>Hi ${escapeHtml(name || 'there')},</p>
        <p>Use this 6-digit code to sign in to your 1-on-1 support chat:</p>
        <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #075e54; background: #f0fdf4; padding: 14px 20px; border-radius: 8px; text-align: center; margin: 18px 0;">
          ${escapeHtml(code)}
        </div>
        <p style="color: #6b7280; font-size: 13px;">This code expires in 10 minutes. If you didn't request this, you can safely ignore this email.</p>
      </div>
    `,
  });

  return { sentViaSmtp: true };
}

async function sendAdminReplyNotification(toEmail, name, replyText) {
  const transporter = createTransporter();
  if (!transporter) return false;

  try {
    const from = process.env.SMTP_FROM || process.env.SMTP_USER;
    await transporter.sendMail({
      from,
      to: toEmail,
      subject: 'New reply from Support Team',
      text: `Hi ${name || 'there'},\n\nOur support team replied to your chat:\n\n"${replyText}"\n\nVisit the website chat to continue the conversation.\n`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
          <h3 style="color: #075e54; margin-top: 0;">New Reply from Support Team</h3>
          <p>Hi ${escapeHtml(name || 'there')},</p>
          <blockquote style="border-left: 4px solid #25d366; margin: 16px 0; padding: 10px 14px; background: #f9fafb; color: #111827;">
            ${escapeHtml(replyText)}
          </blockquote>
          <p style="color: #6b7280; font-size: 13px;">Open the chat on our website to reply.</p>
        </div>
      `,
    });
    return true;
  } catch (err) {
    console.error('Failed to send reply notification email:', err.message);
    return false;
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

module.exports = {
  isSmtpConfigured,
  sendOtpEmail,
  sendAdminReplyNotification,
};
