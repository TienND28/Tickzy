import { User, type IUser } from "../models/user.model";
import { SessionService } from "../services/session.service";

export const UserService = {
  async getAllFilteredUsers(
    options: {
      page?: number;
      limit?: number;
      sortField?: string;
      sortOrder?: "asc" | "desc";
      status?: "active" | "inactive" | "all";
      role?: string;
      search?: string;
    } = {}
  ) {
    const {
      page = 1,
      limit = 10,
      sortField = "createdAt",
      sortOrder = "desc",
      status = "all",
      role,
      search,
    } = options;

    const filter: any = {};

    // lọc trạng thái
    if (status === "active") filter.isActive = true;
    else if (status === "inactive") filter.isActive = false;

    // lọc role
    if (role) filter.role = role;

    // search theo name/email/phone
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;
    const sort: any = { [sortField]: sortOrder === "desc" ? -1 : 1 };

    const [data, total] = await Promise.all([
      User.find(filter).select("-password").sort(sort).skip(skip).limit(limit),

      User.countDocuments(filter),
    ]);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  async getUserById(id: string) {
    return User.findById(id).select("-password");
  },

  async getUserByEmail(email: string) {
    return User.findOne({ email: email.toLowerCase() }).select("-password");
  },

  async createUser(data: Partial<IUser>) {
    const user = new User(data);
    return user.save();
  },

  async updateUser(id: string, data: Partial<IUser>) {
    return User.findByIdAndUpdate(id, data, { new: true }).select("-password");
  },

  async updateRole(id: string, role: "admin" | "organizer" | "attendee") {
    const user = await User.findById(id);
    if (!user) {
      throw new Error("User not found");
    }

    const oldRole = user.role;

    if(oldRole !== role ){
      await SessionService.removeByUserId(id);
    }
    user.role = role;
    await user.save();

    return user;
  },

  async softDelete(id: string) {
    const user = await User.findById(id);
    if (!user) throw new Error("User not found");

    if (!user.isActive) throw new Error("User already deactivated");

    user.isActive = false;
    return user.save();
  },

  async remove(id: string) {
    const user = await User.findById(id);
    if (!user) throw new Error("User not found");

    await user.deleteOne();
    return true;
  },
};
