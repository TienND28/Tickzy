import { createVerificationTemplate } from "../email/templates/verification.template";
import { createPasswordResetOtpTemplate } from "../email/templates/passwordResetOtp.template";
import { createWalletDepositSuccessTemplate } from "../email/templates/walletDepositSuccess.template";
import { createTicketPurchaseSuccessTemplate } from "../email/templates/ticketPurchaseSuccess.template";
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

  async sendTicketPurchaseSuccessEmail(params: {
    to: string;
    buyerName: string;
    eventName: string;
    ticketTypeName: string;
    quantity: number;
    ticketPrice: number;
    totalAmount: number;
    ticketCode: string;
    eventStartTime?: Date;
    eventEndTime?: Date;
    venueName?: string;
    orderCode?: string;
    purchasedAt?: Date;
    currency?: string;
  }) {
    const html = createTicketPurchaseSuccessTemplate({
      buyerName: params.buyerName,
      eventName: params.eventName,
      ticketTypeName: params.ticketTypeName,
      quantity: params.quantity,
      ticketPrice: params.ticketPrice,
      totalAmount: params.totalAmount,
      ticketCode: params.ticketCode,
      eventStartTime: params.eventStartTime,
      eventEndTime: params.eventEndTime,
      venueName: params.venueName,
      orderCode: params.orderCode,
      purchasedAt: params.purchasedAt,
      currency: params.currency,
    });

    await this.sendEmail(
      params.to,
      `🎉 Ticket Confirmed - ${params.eventName}`,
      html
    );

    console.log(`[EMAIL] Ticket purchase confirmation sent to ${params.to} for event "${params.eventName}"`);
  },

  async sendEventReminderEmail(params: {
    to: string;
    userName: string;
    eventName: string;
    eventStartTime: Date;
    venueName?: string;
  }) {
    const formattedDate = params.eventStartTime.toLocaleString("vi-VN", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
        <h2 style="color: #333;">Sự kiện sắp diễn ra!</h2>
        <p>Xin chào <strong>${params.userName}</strong>,</p>
        <p>Đây là lời nhắc rằng sự kiện <strong>"${params.eventName}"</strong> mà bạn đã đăng ký sẽ diễn ra vào ngày mai.</p>
        
        <div style="background-color: #f9f9f9; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>🕒 Thời gian:</strong> ${formattedDate}</p>
          ${params.venueName ? `<p style="margin: 5px 0;"><strong>📍 Địa điểm:</strong> ${params.venueName}</p>` : ''}
        </div>

        <p>Vui lòng kiểm tra lại vé của bạn và đến đúng giờ nhé!</p>
        <p>Hẹn gặp lại bạn tại sự kiện.</p>
        
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="color: #888; font-size: 12px;">Email này được gửi tự động từ hệ thống quản lý sự kiện.</p>
      </div>
    `;

    await this.sendEmail(
      params.to,
      `[Nhắc nhở] Sự kiện "${params.eventName}" sẽ diễn ra vào ngày mai`,
      html
    );

    console.log(`[EMAIL] Event reminder sent to ${params.to} for event "${params.eventName}"`);
  },
};
