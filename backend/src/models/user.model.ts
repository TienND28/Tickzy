import mongoose, { Schema, Document } from "mongoose";

export type UserRole = "admin" | "organizer" | "attendee";

export interface IUser extends Document {
  name?: string;
  phone?: string;
  email: string;
  password?: string;
  role: UserRole;
  organization?: string; // for organizer
  preferences?: string[]; // for attendee
  gender?: string;
  birthday?: Date;
  googleId?: string;
  avatar?: string | null; // ✅ new field
  lastLoginAt?: Date | null;
  isVerified?: boolean;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, trim: true },
    phone: { type: String, trim: true, default: null },
    email: { type: String, required: true, unique: true, lowercase: true, index: true  },
  // password is optional to support OAuth users (Google) who don't have a local password
  password: { type: String, required: false, default: null },

    role: {
      type: String,
      enum: ["admin", "organizer", "attendee"],
      default: "attendee",
    },

    organization: { type: String, default: null },
    preferences: [{ type: String }],
    gender: { type: String, enum: ["Male", "Female", "Other"], default: null },
    birthday: { type: Date, default: null },
    googleId: { type: String, unique: true, sparse: true},
    avatar: { type: String, default: null }, 

    lastLoginAt: { type: Date, default: null },
    isVerified: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>("User", userSchema);
