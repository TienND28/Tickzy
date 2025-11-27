import type { Request, Response } from "express";
import { UserService } from "../../services/user.service";
import { sanitizeUser } from "../../utils/sanitizeUser";
import { validateInput } from "../../utils/validation/validateInput";
import { IdDto } from "../../dtos/id.dto";
import { UpdateUserRoleDto } from "../../dtos/user.dto";

export const AdminUserController = {
  async getAll(req: Request, res: Response) {
    try {
      const result = await UserService.getAllFilteredUsers({
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 10,
        sortField: (req.query.sortField as string) || "createdAt",
        sortOrder: (req.query.sortOrder as "asc" | "desc") || "desc",
        status: (req.query.status as "active" | "inactive" | "all") || "all",
        role: req.query.role as string,
        search: req.query.search as string,
      });

      return res.status(200).json({
        success: true,
        data: result.data.map(sanitizeUser),
        pagination: result.pagination,
      });
    } catch (error: any) {
      console.error("[UserController][getAll] Error:", error);
      return res.status(500).json({ success: false, message: error.message });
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

  async updateRole(req: Request, res: Response) {
    try {
      const { id } = (await validateInput(IdDto, req.params)).data;
      const { role } = (await validateInput(UpdateUserRoleDto, req.body)).data;

      const updatedUser = await UserService.updateRole(id, role);

      return res.status(200).json({
        data: sanitizeUser(updatedUser)
      });
    } catch (error: any) {
      console.error("[AdminUserController][updateRole] Error:", error);

      if (error.message.includes("not found")) {
        return res.status(404).json({ success: false, message: error.message });
      }

      if (error.message.includes("Validation failed")) {
        return res.status(400).json({ success: false, message: error.message });
      }

      return res.status(500).json({ success: false, message: error.message });
    }
  },

  async softDelete(req: Request, res: Response) {
    try {
      const{id} = (await validateInput(IdDto, req.params)).data;

      const force = req.query.force === "true";
      if (force) {
        await UserService.remove(id);
        console.warn(`[UserController][remove] User permanently removed: ${id}`);
        return res.status(200).json({ message: "User removed successfully" });
      }

      await UserService.softDelete(id);
      console.warn(`[UserController][softDelete] User soft deleted: ${id}`);
      return res.status(200).json({ message: "User soft deleted successfully" });
    } catch (error: any) {
      console.error("[UserController][softDelete] Error:", error);

      if (error.message === "User not found" || error.message === "User already deactivated")
        return res.status(404).json({ success: false, message: error.message });

      if (error.message.includes("Validation failed"))
        return res.status(400).json({ success: false, message: error.message });

      return  res.status(500).json({ message: error.message });
    }
  },
};
