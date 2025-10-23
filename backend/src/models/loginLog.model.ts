import mongoose, { Schema, Document, type ObjectId } from "mongoose";
import { AUTH_CONFIG } from "../configs/auth.config";

export interface ILoginLog extends Document {
  userId?: ObjectId;
  email: string;
  ipAddress?: string;
  userAgent?: string;
  loginTime: Date;
  status: "success" | "failed";
  failureReason?: string;
}

const loginLogSchema = new Schema<ILoginLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    email: { type: String, required: true },
    ipAddress: { type: String },
    userAgent: { type: String },
    loginTime: { type: Date, default: Date.now },
    status: { type: String, enum: ["success", "failed"], required: true },
    failureReason: { type: String },
  },
  { timestamps: true }
);

loginLogSchema.index(
  { loginTime: 1 },
  { expireAfterSeconds: AUTH_CONFIG.LOGIN_LOG_RETENTION_DAYS * 24 * 60 * 60 }
);

export const LoginLog = mongoose.model<ILoginLog>("LoginLog", loginLogSchema);
