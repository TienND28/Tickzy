import type { Request, Response } from "express";
import { UserService } from "../../services/user.service";
import { sanitizeUser } from "../../utils/sanitizeUser";

export const AdminUserController = {
  async getAll(req: Request, res: Response) {
    try {
      const includeInactive = req.query.includeInactive === "true";
      const users = await UserService.getAllUsers(!includeInactive);
      return res.json({
        success: true,
        data: users.map(sanitizeUser),
        message: includeInactive ? "Fetched all users (including inactive)" : "Fetched active users",
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: "Server error", error });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const user = await UserService.getUserById(req.params.id);
      if (!user) return res.status(404).json({ success: false, message: "User not found" });
      return res.json({ success: true, data: sanitizeUser(user) });
    } catch (error) {
      return res.status(500).json({ success: false, message: "Server error", error });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const user = await UserService.createUser(req.body);
      return res.status(201).json({
        success: true,
        data: sanitizeUser(user),
        message: "User created successfully",
      });
    } catch (error) {
      return res.status(400).json({ success: false, message: "Cannot create user", error });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const updated = await UserService.updateUser(req.params.id, req.body);
      if (!updated) return res.status(404).json({ success: false, message: "User not found" });
      return res.json({
        success: true,
        data: sanitizeUser(updated),
        message: "User updated successfully",
      });
    } catch (error) {
      return res.status(400).json({ success: false, message: "Cannot update user", error });
    }
  },

  async deactivate(req: Request, res: Response) {
    try {
      const deactivated = await UserService.deactivateUser(req.params.id);
      if (!deactivated) return res.status(404).json({ success: false, message: "User not found" });

      return res.json({
        success: true,
        message: "User has been deactivated (hidden)",
        data: sanitizeUser(deactivated),
      });
    } catch (error) {
      return res.status(400).json({ success: false, message: "Cannot deactivate user", error });
    }
  },
};
