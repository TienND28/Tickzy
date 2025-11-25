import { Schema, model, Document, Types } from "mongoose";

export interface INotification extends Document {
  title: string;
  content: string;
  type: Types.ObjectId;
  target: Types.ObjectId;
  targetUsers?: string[];
  isActive?: boolean;
  // image?: string; // ảnh optional
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    content: {
      type: String,
      required: true,
    },

    type: {
      type: Schema.Types.ObjectId,
      ref: "NotificationType",
      required: true,
    },

    target: {
      type: Schema.Types.ObjectId,
      ref: "NotificationTarget",
      required: true,
    },

    targetUsers: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },

    // image: {
    //   type: String,
    //   required: false,
    //   default: null,
    // },
  },
  {
    timestamps: true,
  }
);

export const Notification = model<INotification>(
  "Notification",
  NotificationSchema
);
