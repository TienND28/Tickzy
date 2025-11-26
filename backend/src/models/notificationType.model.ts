import { Schema, model, Document } from "mongoose";

export interface INotificationType extends Document {
  key: string;
  description?: string;
}

const NotificationTypeSchema = new Schema<INotificationType>({
  key: { type: String, required: true, unique: true },
  description: { type: String, required: false },
});

export const NotificationType = model<INotificationType>(
  "NotificationType",
  NotificationTypeSchema
);
