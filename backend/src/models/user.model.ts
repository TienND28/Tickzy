import mongoose, { Schema, Document } from "mongoose";

export type UserRole = "admin" | "organizer" | "attendee";

export interface IUser extends Document {
  fullName?: string;
  phone?: string;
  email: string;
  password?: string; // Optional for Google users
  googleId?: string; // Google user ID
  avatar?: string; // Profile picture URL
  role: UserRole;
  organization?: string; 
  preferences?: string[]; // for attendee
  gender?: string;
  birthday?: Date;
  isOrganizerApproved?: boolean; 
  organizerVerifiedAt?: Date; 
}

const userSchema = new Schema<IUser>(
  {
    fullName: { type: String, trim: true },
    phone: { type: String, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String }, // Not required for Google users
    googleId: { type: String, unique: true, sparse: true }, // Google user ID
    avatar: { type: String }, // Profile picture URL

    // 🔹 role luôn mặc định là attendee khi đăng ký
    role: {
      type: String,
      enum: ["admin", "organizer", "attendee"],
      default: "attendee",
    },

    organization: { type: String }, // for organizer
    preferences: [{ type: String }], // for attendee
    gender: { type: String, enum: ["Male", "Female", "Other"] },
    birthday: { type: Date },

    // 🔹 xác định user đã được duyệt làm organizer hay chưa
    isOrganizerApproved: {
      type: Boolean,
      default: false,
    },

    // ngày được duyệt làm organizer
    organizerVerifiedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>("User", userSchema);