import nodemailer from "nodemailer";
import { ENV } from "../../configs/env";

/** ────────────────────────────────
 *   Lazy transporter initialization
 *  ──────────────────────────────── */
export let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (!ENV.EMAIL_ENABLED) return null;

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: ENV.SMTP_HOST,
      port: Number(ENV.SMTP_PORT),
      secure: ENV.SMTP_SECURE,
      auth: {
        user: ENV.SMTP_USER,
        pass: ENV.SMTP_PASS,
      },
    });
  }

  return transporter;
}

/** ────────────────────────────────
 *   Send verification email
 *  ──────────────────────────────── */
export const sendVerificationEmail = async (to: string, verifyLink: string) => {
  if (!ENV.EMAIL_ENABLED) {
    console.log(
      "[SMTP] Email sending is disabled (EMAIL_ENABLED=false). Skipping send to",
      to
    );
    return;
  }

  const tr = getTransporter();
  if (!tr) {
    console.warn("[SMTP] Transporter not available");
    return;
  }

  const html = `
    <h2>Confirm your email address</h2>
      <p>Please verify your email by clicking the button below:</p>
     <a href="${verifyLink}" style="padding: 10px 20px; background-color:#5B86E5;color:white;text-decoration:none;border-radius:6px;">Verify Email</a>
     <p>If you did not create an account, you can ignore this email.</p>
   `;

  await tr.sendMail({
    from: `"${ENV.EMAIL_FROM_NAME}" <${ENV.SMTP_USER}>`,
    to,
    subject: "Verify your email address",
    html,
  });

  console.log(`[SMTP] Verification email sent to ${to}`);
};
