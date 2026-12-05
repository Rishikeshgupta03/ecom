import nodemailer, { type Transporter } from "nodemailer";

export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface MailResult {
  delivered: boolean;
  error?: string;
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
}

/**
 * Public base URL used in links inside emails. Set NEXT_PUBLIC_APP_URL in
 * production so reset and verification links point at the real domain.
 */
export function getAppUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_API_URL;
  return (configured || "http://localhost:3000").replace(/\/+$/, "");
}

function createTransport(): Transporter {
  const port = Number(process.env.SMTP_PORT || 587);

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER as string,
      pass: process.env.SMTP_PASS as string,
    },
  });
}

/**
 * Sends an email when SMTP is configured. Without SMTP the message is logged
 * instead of thrown, so registration and password reset keep working in
 * development and the API can hand the link back for local testing.
 */
export async function sendMail(message: MailMessage): Promise<MailResult> {
  if (!isSmtpConfigured()) {
    console.log(
      `[email] SMTP not configured. Skipped "${message.subject}" to ${message.to}.`
    );
    return { delivered: false, error: "SMTP is not configured" };
  }

  try {
    await createTransport().sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });

    return { delivered: true };
  } catch (error) {
    console.error("[email] Failed to send email:", error);
    return { delivered: false, error: "Could not send email" };
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderEmail(options: {
  heading: string;
  body: string;
  buttonLabel?: string;
  buttonUrl?: string;
  footer?: string;
}): string {
  const button =
    options.buttonLabel && options.buttonUrl
      ? `<p style="margin:28px 0">
           <a href="${options.buttonUrl}"
              style="background:#111;color:#fff;padding:14px 24px;border-radius:8px;text-decoration:none;font-weight:600;display:inline-block">
             ${escapeHtml(options.buttonLabel)}
           </a>
         </p>
         <p style="font-size:12px;color:#666;word-break:break-all">
           If the button does not work, copy this link:<br />${options.buttonUrl}
         </p>`
      : "";

  return `<div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;color:#111">
    <h1 style="font-size:22px;letter-spacing:2px;margin:0 0 8px">STEPX</h1>
    <h2 style="font-size:20px;margin:24px 0 12px">${escapeHtml(options.heading)}</h2>
    <div style="font-size:15px;line-height:1.6;color:#333">${options.body}</div>
    ${button}
    <hr style="border:none;border-top:1px solid #eee;margin:32px 0 16px" />
    <p style="font-size:12px;color:#888">${
      options.footer || "You received this email because of activity on your STEPX account."
    }</p>
  </div>`;
}

export { escapeHtml };
