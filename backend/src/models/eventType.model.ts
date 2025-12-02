import { Schema, model, Document } from "mongoose";

export interface IEventType extends Document {
  name: string;
  description?: string;
  isActive?: boolean;
}

const EventTypeSchema = new Schema<IEventType>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
      isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

EventTypeSchema.index({ name: 1 });

export const EventType = model<IEventType>("EventType", EventTypeSchema);
