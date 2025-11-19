import mongoose, { Schema, Document } from "mongoose";

export type ApprovalStatus = "pending" | "approved" | "rejected";
export type ViolationType = "spam" | "prohibited_content" | "misinformation" | "copyright" | "other";

export interface IEventApproval extends Document {
  eventId: mongoose.Types.ObjectId;
  organizerId: mongoose.Types.ObjectId;
  status: ApprovalStatus;
  violationTypes?: ViolationType[];
  reason?: string;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
}

const eventApprovalSchema = new Schema<IEventApproval>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true, index: true },
    organizerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    violationTypes: [{ type: String, enum: ["spam", "prohibited_content", "misinformation", "copyright", "other"] }],
    reason: { type: String },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const EventApproval = mongoose.model<IEventApproval>("EventApproval", eventApprovalSchema);