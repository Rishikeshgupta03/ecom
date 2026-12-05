import crypto from "crypto";
import User, { IUser } from "@/lib/db/models/User";
import {
  getAppUrl,
  isSmtpConfigured,
  renderEmail,
  sendMail,
} from "@/lib/email/mailer";

const RESET_TTL_MS = 30 * 60 * 1000; // 30 minutes
const VERIFY_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function createRawToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

/** Only the hash is stored, so a database leak cannot be used to reset accounts. */
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/**
 * Links are only echoed back to the browser when there is no SMTP server and
 * the app is not in production, which keeps local testing possible.
 */
export function canExposeDevLinks(): boolean {
  return !isSmtpConfigured() && process.env.NODE_ENV !== "production";
}

export interface SentLink {
  link: string;
  delivered: boolean;
}

export async function sendVerificationEmail(user: IUser): Promise<SentLink> {
  const token = createRawToken();
  // Only the token fields are written, so saving never re-validates the whole
  // user document (an incomplete legacy record must not block the email).
  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        emailVerificationToken: hashToken(token),
        emailVerificationExpires: new Date(Date.now() + VERIFY_TTL_MS),
      },
    }
  );

  const link = `${getAppUrl()}/verify-email?token=${token}`;

  const result = await sendMail({
    to: user.email,
    subject: "Verify your STEPX email",
    text: `Hi ${user.name},\n\nConfirm your email address to finish setting up your STEPX account:\n${link}\n\nThis link expires in 24 hours. If you did not create an account, ignore this email.`,
    html: renderEmail({
      heading: `Welcome, ${user.name}`,
      body: "<p>Confirm your email address to finish setting up your STEPX account. The link is valid for 24 hours.</p>",
      buttonLabel: "Verify email",
      buttonUrl: link,
      footer: "If you did not create a STEPX account you can ignore this email.",
    }),
  });

  return { link, delivered: result.delivered };
}

export async function sendPasswordResetEmail(user: IUser): Promise<SentLink> {
  const token = createRawToken();
  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        resetPasswordToken: hashToken(token),
        resetPasswordExpires: new Date(Date.now() + RESET_TTL_MS),
      },
    }
  );

  const link = `${getAppUrl()}/reset-password?token=${token}`;

  const result = await sendMail({
    to: user.email,
    subject: "Reset your STEPX password",
    text: `Hi ${user.name},\n\nWe received a request to reset your STEPX password. Choose a new password here:\n${link}\n\nThis link expires in 30 minutes. If you did not ask for this, you can ignore this email.`,
    html: renderEmail({
      heading: "Reset your password",
      body: "<p>We received a request to reset your STEPX password. The link below is valid for 30 minutes.</p>",
      buttonLabel: "Choose a new password",
      buttonUrl: link,
      footer:
        "If you did not request a password reset, you can safely ignore this email.",
    }),
  });

  return { link, delivered: result.delivered };
}
