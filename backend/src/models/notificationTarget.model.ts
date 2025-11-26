import { Schema, model, Document } from "mongoose";

export interface INotificationTarget extends Document {
  key: string;
  description?: string;
}

const NotificationTargetSchema = new Schema<INotificationTarget>({
  key: { type: String, required: true, unique: true },
  description: { type: String, required: false },
});

export const NotificationTarget = model<INotificationTarget>(
  "NotificationTarget",
  NotificationTargetSchema
);
