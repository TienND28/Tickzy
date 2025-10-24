import mongoose, { Schema, Document } from "mongoose";

export type UserRole = "admin" | "organizer" | "attendee";

export interface IUser extends Document {
  name?: string;
  phone?: string;
  email: string;
  password?: string;
  role: UserRole;
  organization?: string;
  preferences?: string[];
  gender?: string;
  birthday?: Date;
  googleId?: string;
  avatar?: string | null;
  lastLoginAt?: Date | null;
  isVerified?: boolean; // email xác thực
  isActive?: boolean;   // trạng thái hoạt động
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, trim: true },
    phone: { type: String, trim: true, default: null },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    password: { type: String, default: null },

    role: {
      type: String,
      enum: ["admin", "organizer", "attendee"],
      default: "attendee",
    },

    organization: { type: String, default: null },
    preferences: [{ type: String }],
    gender: { type: String, enum: ["Male", "Female", "Other"], default: null },
    birthday: { type: Date, default: null },
    googleId: { type: String, unique: true, sparse: true },
    avatar: { type: String, default: null },

    lastLoginAt: { type: Date, default: null },
    isVerified: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>("User", userSchema);
