import { createVerificationTemplate } from "../email/templates/verification.template";
import { createPasswordResetOtpTemplate } from "../email/templates/passwordResetOtp.template";
import { createWalletDepositSuccessTemplate } from "../email/templates/walletDepositSuccess.template";
import { generateToken } from "../utils/jwt/jwtUtil";
import { ENV } from "../configs/env";
import nodemailer from "nodemailer";

let transporter: nodemailer.Transporter | null = null;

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

export const EmailService = {
  async sendEmail(to: string, subject: string, html: string) {
    if (!ENV.EMAIL_ENABLED) {
      console.log(
        `[EMAIL] Email sending is disabled. Skipping send to ${to}`
      );
      return;
    }

    const transporter = getTransporter();
    if (!transporter) {
      console.warn("[EMAIL] Transporter not available");
      return;
    }

    await transporter.sendMail({
      from: `"${ENV.EMAIL_FROM_NAME}" <${ENV.SMTP_USER}>`,
      to,
      subject,
      html,
    });

    console.log(`[EMAIL] Email sent to ${to} with subject "${subject}"`);
  },

  async sendVerificationEmail(user: any) {
    const token = generateToken(String(user._id), undefined, {
      purpose: "verify_email",
    });

    const verifyLink = `${ENV.API_URL}/api/email/verify/${token}`;

    const emailTemplate = createVerificationTemplate(verifyLink);

    await this.sendEmail(
      user.email,
      "Verify your email address",
      emailTemplate
    );
  },

  async sendPasswordResetOtp(
    email: string,
    otp: string,
    name?: string,
    expiresInMinutes = 10
  ) {
    const template = createPasswordResetOtpTemplate(
      otp,
      name || email,
      expiresInMinutes
    );
    await this.sendEmail(
      email,
      "Your password reset code",
      template
    );
  },

  async sendWalletDepositSuccessEmail(params: {
    to: string;
    name: string;
    amount: number;
    currency?: string;
    newBalance?: number;
    orderCode?: string;
    paidAt?: Date;
  }) {
    const html = createWalletDepositSuccessTemplate({
      name: params.name,
      amount: params.amount,
      currency: params.currency,
      newBalance: params.newBalance,
      orderCode: params.orderCode,
      paidAt: params.paidAt,
    });

    await this.sendEmail(
      params.to,
      "Wallet deposit confirmed",
      html
    );
  },
};
