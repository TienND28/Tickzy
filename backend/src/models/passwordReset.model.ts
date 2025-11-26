import { Schema, model, type Document } from "mongoose";

export interface IPasswordReset extends Document {
  email: string;
  otpHash: string;
  otpExpiresAt: Date;
  attempts: number;
  verified: boolean;
  resetToken?: string | null;
  resetTokenExpiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const PasswordResetSchema = new Schema<IPasswordReset>(
  {
    email: { type: String, required: true, lowercase: true, index: true },
    otpHash: { type: String, required: true },
    otpExpiresAt: { type: Date, required: true, index: true },
    attempts: { type: Number, default: 0 },
    verified: { type: Boolean, default: false },
    resetToken: { type: String, default: null },
    resetTokenExpiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

PasswordResetSchema.index({ otpExpiresAt: 1 }, { expireAfterSeconds: 0 });
PasswordResetSchema.index({ email: 1, createdAt: -1 });

export const PasswordReset = model<IPasswordReset>(
  "PasswordReset",
  PasswordResetSchema
);




