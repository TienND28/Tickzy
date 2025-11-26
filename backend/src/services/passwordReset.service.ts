import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { PasswordReset } from "../models/passwordReset.model";
import { User } from "../models/user.model";
import { EmailService } from "./email.service";
import { AuthService } from "./auth.service";

const OTP_LENGTH = 6;
const OTP_EXPIRY_MINUTES = 10;
const RESET_TOKEN_EXPIRY_MINUTES = 15;
const MAX_ATTEMPTS = 5;

function generateNumericOtp(length = OTP_LENGTH) {
  const digits = "0123456789";
  let otp = "";
  for (let i = 0; i < length; i++) {
    otp += digits[Math.floor(Math.random() * digits.length)];
  }
  return otp;
}

export const PasswordResetService = {
  async sendOtp(emailRaw: string) {
    const email = emailRaw.toLowerCase();
    const user = await User.findOne({ email });
    if (!user) {
      throw new Error("Email is not registered");
    }
    if (!user.password) {
      throw new Error("This account does not have a password to reset");
    }

    await PasswordReset.deleteMany({ email });

    const otp = generateNumericOtp();
    const otpHash = await bcrypt.hash(otp, 10);
    const otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    await PasswordReset.create({
      email,
      otpHash,
      otpExpiresAt,
      attempts: 0,
      verified: false,
    });

    await EmailService.sendPasswordResetOtp(user.email, otp, user.name ?? undefined, OTP_EXPIRY_MINUTES);

    return {
      email: user.email,
      expiresIn: OTP_EXPIRY_MINUTES * 60,
    };
  },

  async verifyOtp(emailRaw: string, otp: string) {
    const email = emailRaw.toLowerCase();
    const record = await PasswordReset.findOne({ email }).sort({ createdAt: -1 });
    if (!record) {
      throw new Error("OTP not found or has expired");
    }
    if (record.otpExpiresAt.getTime() < Date.now()) {
      throw new Error("OTP has expired");
    }
    if (record.attempts >= MAX_ATTEMPTS) {
      throw new Error("Too many invalid attempts. Please request a new OTP.");
    }

    const isMatch = await bcrypt.compare(otp, record.otpHash);
    if (!isMatch) {
      record.attempts += 1;
      await record.save();
      throw new Error("Invalid OTP");
    }

    const resetToken = randomUUID();
    const resetTokenExpiresAt = new Date(
      Date.now() + RESET_TOKEN_EXPIRY_MINUTES * 60 * 1000
    );

    record.verified = true;
    record.resetToken = resetToken;
    record.resetTokenExpiresAt = resetTokenExpiresAt;
    await record.save();

    return {
      email,
      resetToken,
      expiresIn: RESET_TOKEN_EXPIRY_MINUTES * 60,
    };
  },

  async resetPassword(emailRaw: string, resetToken: string, newPassword: string) {
    const email = emailRaw.toLowerCase();
    const record = await PasswordReset.findOne({
      email,
      resetToken,
      verified: true,
    }).sort({ createdAt: -1 });

    if (!record) {
      throw new Error("Reset token is invalid or has expired");
    }

    if (!record.resetTokenExpiresAt || record.resetTokenExpiresAt.getTime() < Date.now()) {
      throw new Error("Reset token has expired");
    }

    const user = await User.findOne({ email });
    if (!user) {
      throw new Error("Account not found");
    }

    user.password = await AuthService.hashPassword(newPassword);
    await user.save();

    await PasswordReset.deleteMany({ email });

    return { email: user.email };
  },
};




