import { User, type IUser } from "../models/user.model";

export const UserService = {
  async getAllUsers(activeOnly = true) {
    const query = activeOnly ? { isActive: true } : {};
    return User.find(query).select("-password");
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

  async deactivateUser(id: string) {
    return User.findByIdAndUpdate(id, { isActive: false }, { new: true }).select("-password");
  },
};
