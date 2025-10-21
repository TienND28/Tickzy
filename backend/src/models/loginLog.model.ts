import mongoose, { Schema, Document, type ObjectId } from "mongoose";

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
  {
    timestamps: true, 
  }
);

loginLogSchema.index({ email: 1, loginTime: -1 });

export const LoginLog = mongoose.model<ILoginLog>("LoginLog", loginLogSchema);
