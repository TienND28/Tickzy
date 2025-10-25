import mongoose, { Schema, Document } from "mongoose";

export interface IEventType extends Document {
  name: string;
  description?: string | null;
  isActive: boolean;
}

const eventTypeSchema = new Schema<IEventType>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const EventType = mongoose.model<IEventType>("EventType", eventTypeSchema);
