import nodemailer from 'nodemailer';

const DEFAULT_NOTIFY_EMAIL = 'gemeppm@gmail.com';

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function getMailerConfig() {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = process.env.SMTP_PASS || '';
  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE === 'true'
    : port === 465;
  const to = (process.env.NOTIFY_EMAIL || DEFAULT_NOTIFY_EMAIL).trim();
  const from = (process.env.SMTP_FROM || user).trim();

  return {
    configured: Boolean(user && pass && to),
    host,
    port,
    secure,
    user,
    pass,
    to,
    from,
  };
}

let cachedTransporter = null;
let cachedKey = '';

function getTransporter(config) {
  const key = `${config.host}:${config.port}:${config.secure}:${config.user}:${config.pass}`;
  if (!cachedTransporter || cachedKey !== key) {
    cachedTransporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.pass,
      },
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 7000,
    });
    cachedKey = key;
  }
  return cachedTransporter;
}

export async function sendApprovalRequestEmail(user, adminUrl) {
  const config = getMailerConfig();
  if (!config.configured) {
    console.warn(
      '[mailer] SMTP_USER / SMTP_PASS not configured; skipping approval notification email.'
    );
    return { sent: false, reason: 'not_configured' };
  }

  const fullName = `${user.firstName} ${user.lastName}`;
  const subject = `EEU Approval Request: ${fullName} (${user.eeuId})`;

  const textLines = [
    'A new user has requested approval for the EEU Site Category Assessment system:',
    '',
    `Name: ${fullName}`,
    `EEU ID: ${user.eeuId}`,
    `Phone: ${user.phoneNumber || '—'}`,
    `Role: ${user.role}`,
    `Submitted: ${new Date(user.createdAt).toLocaleString()}`,
    ...(adminUrl ? ['', `Review & approve here: ${adminUrl}`] : []),
  ];

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,Arial,sans-serif;color:#162419;line-height:1.5">
      <h2 style="margin:0 0 10px;color:#2f7a38">New EEU Access Approval Request</h2>
      <p style="margin:0 0 12px">A new user has submitted registration details and is waiting for approval:</p>
      <table style="border-collapse:collapse;font-size:14px">
        <tr><td style="padding:4px 12px 4px 0;color:#586c5c"><b>Name</b></td><td style="padding:4px 0">${escapeHtml(fullName)}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#586c5c"><b>EEU ID</b></td><td style="padding:4px 0">${escapeHtml(user.eeuId)}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#586c5c"><b>Phone</b></td><td style="padding:4px 0">${escapeHtml(user.phoneNumber || '—')}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#586c5c"><b>Role</b></td><td style="padding:4px 0">${escapeHtml(user.role)}</td></tr>
      </table>
      ${
        adminUrl
          ? `<p style="margin:16px 0 0"><a href="${escapeHtml(adminUrl)}" style="display:inline-block;background:#2f7a38;color:#fff;text-decoration:none;padding:9px 14px;border-radius:7px;font-weight:600">Review &amp; Approve in Admin Portal</a></p>`
          : ''
      }
    </div>
  `;

  const transporter = getTransporter(config);
  await transporter.sendMail({
    from: config.from || config.user,
    to: config.to,
    subject,
    text: textLines.join('\n'),
    html,
  });

  return { sent: true, to: config.to };
}
