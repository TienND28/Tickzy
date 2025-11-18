import { Organization } from "../models/organization.model";
import { Membership } from "../models/membership.model";
import type { IOrganization } from "../models/organization.model";
import type { CreateOrganizationDto, UpdateOrganizationDto } from "../dtos/organization.dto";
import mongoose from "mongoose";

export class OrganizationService {
  static async create({ data, userId }: { data: CreateOrganizationDto; userId: mongoose.Types.ObjectId; }): Promise<IOrganization> {
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
      const organization = await Organization.create(
        [
          {
            ...data,
            createdBy: new mongoose.Types.ObjectId(userId),
            membersCount: 1, // owner là người đầu tiên
          },
        ],
        { session }
      );

      await Membership.create(
        [
          {
            user: new mongoose.Types.ObjectId(userId),
            organization: organization[0]._id,
            role: "owner",
            status: "active",
            joinedAt: new Date(),
          },
        ],
        { session }
      );

      await session.commitTransaction();
      session.endSession();

      return organization[0];
    } catch (err) {
      await session.abortTransaction();
      session.endSession();
      throw err;
    }
  }

  static async findAll(): Promise<IOrganization[]> {
    return Organization.find().populate("createdBy", "name email role");
  }

  static async findById(id: string): Promise<IOrganization | null> {
    return Organization.findById(id).populate("createdBy", "name email role");
  }

  static async update(id: string, data: UpdateOrganizationDto): Promise<IOrganization | null> {
    return Organization.findByIdAndUpdate(id, data, { new: true });
  }

  static async delete(id: string): Promise<IOrganization | null> {
    return Organization.findByIdAndDelete(id);
  }

  static async findByUserOrMembership(
    userId: mongoose.Types.ObjectId,
    membershipOrgIds: mongoose.Types.ObjectId[]
  ): Promise<IOrganization[]> {
    return Organization.find({
      $or: [{ createdBy: userId }, { _id: { $in: membershipOrgIds } }],
    }).populate("createdBy", "name email role");
  }
}
