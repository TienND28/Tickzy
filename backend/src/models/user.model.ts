import mongoose, { Schema, Document } from "mongoose";

export type UserRole = "admin" | "organizer" | "attendee";

export interface IUser extends Document {
  fullName?: string;
  phone?: string;
  email: string;
  password: string;
  role: UserRole;
  organization?: string; // for organizer
  preferences?: string[]; // for attendee
  gender?: string;
  birthday?: Date;
  isOrganizerApproved?: boolean;
  organizerVerifiedAt?: Date;

  currentSessionId?: string | null;
  lastLoginAt?: Date | null;
  isActive?: boolean;
}

const userSchema = new Schema<IUser>(
  {
    fullName: { type: String, trim: true },
    phone: { type: String, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },

    role: {
      type: String,
      enum: ["admin", "organizer", "attendee"],
      default: "attendee",
    },

    organization: { type: String },
    preferences: [{ type: String }],
    gender: { type: String, enum: ["Male", "Female", "Other"] },
    birthday: { type: Date },

    isOrganizerApproved: { type: Boolean, default: false },
    organizerVerifiedAt: { type: Date },

    currentSessionId: { type: String, default: null },
    lastLoginAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>("User", userSchema);
