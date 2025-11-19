import mongoose, { Schema, Document } from "mongoose";

export interface IOrganization extends Document {
  name: string;
  description?: string;
  createdBy: mongoose.Types.ObjectId;
  logo?: string;
  membersCount: number;
}

const organizationSchema = new Schema<IOrganization>(
  {
    name: { type: String, required: true },
    description: { type: String },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    logo: { type: String, default: null },
    membersCount: { type: Number, default: 1 }, 
  },
  { timestamps: true }
);

/**
 * TODO (Future):
 * - Cập nhật membersCount tự động bằng MongoDB Change Streams (xem Membership model).
 * - Có thể dùng Redis cache để tăng tốc thống kê dashboard.
 * - Hoặc dùng aggregation pipeline ảo (virtual field) khi query chi tiết tổ chức:
 *     organizationSchema.virtual("activeMembers", {
 *       ref: "Membership",
 *       localField: "_id",
 *       foreignField: "organization",
 *       count: true,
 *       match: { status: "active" },
 *     });
 */

export const Organization = mongoose.model<IOrganization>(
  "Organization",
  organizationSchema
);
