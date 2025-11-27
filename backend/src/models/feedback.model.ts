import { Schema, model, Document, Types } from "mongoose";

export interface IFeedback extends Document {
  userId: Types.ObjectId | string;
  eventId: Types.ObjectId | string;
  comment: string;
  tags: string[];
  images: string[];
  createdAt: Date;
}

const FeedbackSchema = new Schema<IFeedback>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true, index: true },
    comment: { type: String, required: true },
    tags: { type: [String], default: [] },
    images: { type: [String], default: [] },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Index để tìm kiếm feedback theo event và user
FeedbackSchema.index({ eventId: 1, userId: 1 });

export const FeedbackModel = model<IFeedback>("Feedback", FeedbackSchema);
