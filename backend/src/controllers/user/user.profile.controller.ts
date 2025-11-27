import type { Request, Response } from "express";
import { UserService } from "../../services/user.service";
import { validateInput } from "../../utils/validation/validateInput";
import { UpdateProfileDto } from "../../dtos/user.dto";

export const UserProfileController = {
  /**
   * GET /api/user/profile
   * => Lấy thông tin user hiện tại (ẩn thông tin nhạy cảm)
   */
  async getProfile(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      if (!userId) {
        return res.status(401).json({
          status: false,
          message: "Unauthorized",
        });
      }

      const user = await UserService.getUserById(String(userId));
      if (!user) {
        return res.status(404).json({
          status: false,
          message: "User not found",
        });
      }

      const safeUser = {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        gender: user.gender,
        birthday: user.birthday,
      };

      return res.status(200).json({
        status: true,
        message: "User profile retrieved successfully",
        data: safeUser,
      });
    } catch (error: any) {
      console.error("Get profile error:", error);
      return res.status(500).json({
        status: false,
        message: "Failed to get user profile",
        details: error.message,
      });
    }
  },

  /**
   * PUT /api/user/profile
   * => Cập nhật thông tin cá nhân người dùng
   */
  async updateProfile(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      if (!userId) {
        return res.status(401).json({
          status: false,
          message: "Unauthorized",
        });
      }

      const { data } = await validateInput(UpdateProfileDto, req.body);

      if (data.birthday && typeof data.birthday === "string") {
        data.birthday = new Date(data.birthday);
      }

      const safeUpdateData: {
        name?: string;
        phone?: string;
        avatar?: string | null;
        gender?: string;
        birthday?: Date;
      } = {};

      if (data.name !== undefined) safeUpdateData.name = data.name;
      if (data.phone !== undefined) safeUpdateData.phone = data.phone;
      if (data.avatar !== undefined) safeUpdateData.avatar = data.avatar;
      if (data.gender !== undefined) safeUpdateData.gender = data.gender;
      if (data.birthday !== undefined) safeUpdateData.birthday = data.birthday;

      const updatedUser = await UserService.updateUser(String(userId), safeUpdateData);
      if (!updatedUser) {
        return res.status(404).json({
          status: false,
          message: "User not found",
        });
      }

      const safeUser = {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        avatar: updatedUser.avatar,
        gender: updatedUser.gender,
        birthday: updatedUser.birthday,
      };

      return res.status(200).json({
        status: true,
        message: "Profile updated successfully",
        data: safeUser,
      });
    } catch (error: any) {
      console.error("Update profile error:", error);
      return res.status(400).json({
        status: false,
        message: "Validation or update failed",
        details: error.details || error.message,
      });
    }
  },
};
