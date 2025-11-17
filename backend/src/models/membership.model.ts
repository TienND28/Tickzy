import mongoose, { Schema, Document } from "mongoose";

export type OrgRole = "owner" | "manager" | "readonly";
export type MembershipStatus = "pending" | "active" | "rejected" | "removed";

export interface IMembership extends Document {
  user: mongoose.Types.ObjectId;
  organization: mongoose.Types.ObjectId;
  role: OrgRole;
  status: MembershipStatus;
  inviteToken?: string | null;
  invitedAt?: Date | null;
  joinedAt?: Date | null;
}

const membershipSchema = new Schema<IMembership>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", default: null },
    organization: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    role: {
      type: String,
      enum: ["owner", "manager", "readonly"],
      default: "readonly",
    },
    status: {
      type: String,
      enum: ["pending", "active", "rejected", "removed"],
      default: "pending",
    },
    inviteToken: { type: String, default: null },
    invitedAt: { type: Date, default: Date.now },
    joinedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

/**
 * TODO (Future):
 * - Dùng MongoDB Change Streams để theo dõi thay đổi membership.
 * - Khi có thay đổi insert/update/delete => emit event qua Socket.IO:
 *     const changeStream = Membership.watch();
 *     changeStream.on("change", async (change) => {
 *       if (["insert", "delete", "update"].includes(change.operationType)) {
 *         const orgId = change.fullDocument?.organization || change.documentKey._id;
 *         const count = await Membership.countDocuments({
 *           organization: orgId,
 *           status: "active",
 *         });
 *         io.to(`org_${orgId}`).emit("members:update", { membersCount: count });
 *       }
 *     });
 */
export const Membership = mongoose.model<IMembership>(
  "Membership",
  membershipSchema
);
