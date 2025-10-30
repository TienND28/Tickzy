import { Membership } from "../models/membership.model";
import { Organization } from "../models/organization.model";
import { User } from "../models/user.model";
import type { IMembership } from "../models/membership.model";
import type {
  CreateMembershipDto,
  UpdateMembershipDto,
} from "../dtos/membership.dto";
import mongoose from "mongoose";

export class MembershipService {
  static async create(data: CreateMembershipDto): Promise<IMembership> {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // 1️⃣ Kiểm tra user có tồn tại không
      const userExists = await User.exists({ _id: data.user });
      if (!userExists)
        throw new Error("User not found — cannot invite unregistered email");

      // 2️⃣ Tạo membership
      const membership = await Membership.create(
        [
          {
            ...data,
            organization: new mongoose.Types.ObjectId(data.organization),
            user: new mongoose.Types.ObjectId(data.user),
          },
        ],
        { session }
      );

      // 3️⃣ Nếu membership active thì tăng membersCount
      if (data.status === "active") {
        await Organization.findByIdAndUpdate(
          data.organization,
          { $inc: { membersCount: 1 } },
          { session }
        );
      }

      await session.commitTransaction();
      session.endSession();

      return membership[0];
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw err;
    }
  }

  static async findAll(): Promise<IMembership[]> {
    return Membership.find()
      .populate("organization", "name")
      .populate("user", "name email");
  }

  static async findById(id: string): Promise<IMembership | null> {
    return Membership.findById(id)
      .populate("organization", "name")
      .populate("user", "name email");
  }

  static async update(
    id: string,
    data: UpdateMembershipDto
  ): Promise<IMembership | null> {
    return Membership.findByIdAndUpdate(id, data, { new: true });
  }

  static async delete(id: string): Promise<IMembership | null> {
    const membership = await Membership.findByIdAndDelete(id);
    if (membership && membership.status === "active") {
      await Organization.findByIdAndUpdate(membership.organization, {
        $inc: { membersCount: -1 },
      });
    }
    return membership;
  }
}
