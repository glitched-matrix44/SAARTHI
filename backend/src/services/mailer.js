const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

const getSmtpConfig = () => {
  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = parseInt(process.env.SMTP_PORT || '465', 10);
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const from = (process.env.EMAIL_FROM || (user ? `SAARTHI Support <${user}>` : '')).trim();
  return {
    host,
    port,
    secure: port === 465,
    user,
    pass,
    from,
    configured: Boolean(user && pass && host)
  };
};

/**
 * Send a password reset email via Gmail SMTP (Nodemailer).
 * Sends both a clickable reset link and the raw token, noting the 15-minute expiry.
 */
async function sendPasswordResetEmail({ toEmail, toName, rawToken }) {
  const config = getSmtpConfig();
  if (!config.configured) {
    logger.warn(`[Mailer] SMTP not configured (SMTP_USER/SMTP_PASS missing). Reset email skipped for ${toEmail}.`);
    return { sent: false, reason: 'smtp_not_configured' };
  }

  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
  const resetLink = `${clientUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass
    }
  });

  const textBody = [
    `Hi ${toName || 'there'},`,
    '',
    'We received a request to reset your SAARTHI password.',
    '',
    `Click this link to set a new password (expires in 15 minutes):`,
    resetLink,
    '',
    'Or paste this reset token manually on the Reset Password page:',
    rawToken,
    '',
    'If you did not request this, you can safely ignore this email.',
    '',
    '— SAARTHI (Smart Application, Audit, Resume & Talent Hiring Interface)'
  ].join('\n');

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 520px; line-height: 1.5;">
      <h2 style="color: #2563eb; margin-bottom: 12px;">Reset your SAARTHI password</h2>
      <p>Hi ${toName || 'there'},</p>
      <p>We received a request to reset your password. Click the button below within <strong>15 minutes</strong>:</p>
      <p style="margin: 20px 0;">
        <a href="${resetLink}" style="background: #2563eb; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 6px; display: inline-block; font-weight: 600;">
          Reset Password
        </a>
      </p>
      <p style="font-size: 13px; color: #475569;">Or paste this token manually on the Reset Password page:</p>
      <code style="display: block; background: #f1f5f9; border: 1px solid #e2e8f0; padding: 10px; border-radius: 6px; font-size: 12px; word-break: break-all;">${rawToken}</code>
      <p style="font-size: 12px; color: #64748b; margin-top: 20px;">This token expires in 15 minutes and can only be used once. If you did not request a password reset, ignore this email.</p>
      <p style="font-size: 11px; color: #94a3b8; margin-top: 12px; border-top: 1px solid #e2e8f0; padding-top: 10px;">SAARTHI — Smart Application, Audit, Resume &amp; Talent Hiring Interface</p>
    </div>
  `;

  await transporter.sendMail({
    from: config.from,
    to: toEmail,
    subject: 'SAARTHI Password Reset Instructions',
    text: textBody,
    html: htmlBody
  });

  logger.info(`[Mailer] Password reset email sent to ${toEmail}`);
  return { sent: true };
}

module.exports = {
  getSmtpConfig,
  sendPasswordResetEmail
};
