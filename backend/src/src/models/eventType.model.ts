import { Schema, model, Document } from "mongoose";

export interface IEventType extends Document {
  isActive: boolean;
  name: string;
  description?: string;
}

const EventTypeSchema = new Schema<IEventType>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
  },
  { timestamps: true }
);

EventTypeSchema.index({ name: 1 });

export const EventType = model<IEventType>("EventType", EventTypeSchema);
