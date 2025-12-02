import type { Request, Response } from "express";
import { NotificationService } from "../services/notification.service";
import { validateInput } from "../utils/validation/validateInput";
import { IdDto } from "../dtos/id.dto";
import {
  CreateNotificationDto,
  UpdateNotificationDto,
} from "../dtos/notification.dto";

export const NotificationController = {
  async getAllType(req: Request, res: Response) {
    try {
      const types = await NotificationService.getAllType();
      return res.status(200).json(types);
    } catch (err: any) {
      console.error("[NotificationController][getAllType] Error:", err);
      return res.status(500).json({ message: err.message });
    }
  },

  async getAllTarget(req: Request, res: Response) {
    try {
      const targets = await NotificationService.getAllTarget();
      return res.status(200).json(targets);
    } catch (err: any) {
      console.error("[NotificationController][getAllTarget] Error:", err);
      return res.status(500).json({ message: err.message });
    }
  },

  async getAllFiltered(req: Request, res: Response) {
    try {
      const user = req.user;
      const query = req.query;
      const roleFilter = await NotificationService.buildRoleFilter(user);

      const filters = {
        page: query.page ? Number(query.page) : 1,
        limit: query.limit ? Number(query.limit) : 10,

        search: typeof query.search === "string" ? query.search : undefined,
        type: typeof query.type === "string" ? query.type : undefined,
        target: typeof query.target === "string" ? query.target : undefined,
        sortField:
          typeof query.sortField === "string" ? query.sortField : "createdAt",

        sortOrder:
          query.sortOrder === "asc" ? "asc" : ("desc" as "asc" | "desc"),

        status:
          query.status === "active" ||
          query.status === "deleted" ||
          query.status === "all"
            ? (query.status as "active" | "deleted" | "all")
            : "all",

        roleFilter,
      };

      const data = await NotificationService.getAllFiltered(filters);
      return res.status(200).json(data);
    } catch (error: any) {
      console.error("[NotificationController][getAllFiltered] Error:", error);
      res.status(500).json({ success: false, message: error.message });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const { id } = (await validateInput(IdDto, req.params)).data;
      const notification = await NotificationService.getById(id);
      return res.status(200).json(notification);
    } catch (err: any) {
      console.error("[NotificationController][getById] Error:", err);
      if (err.message.includes("Notification not found"))
        return res.status(404).json({ message: err.message });
      return res.status(500).json({ message: err.message });
    }
  },

  async create(req: Request, res: Response) {
    try {
      if (req.file) {
        req.body.image = req.file.path;
      }
      const { data } = await validateInput(CreateNotificationDto, req.body);

      const result = await NotificationService.create(data);
      return res.status(201).json(result);
    } catch (err: any) {
      console.error("[NotificationController][create] Error:", err);

      if (
        err.message.includes("Validation failed") ||
        err.message.includes("not found")
      ) {
        return res.status(400).json({ message: err.message });
      }

      return res.status(500).json({ message: err.message });
    }
  },

  async update(req: Request, res: Response) {
    try {
      if (req.file) {
        req.body.image = req.file.path;
      }
      const { id } = (await validateInput(IdDto, req.params)).data;
      const { data: updateData } = await validateInput(
        UpdateNotificationDto,
        req.body
      );
      const notification = await NotificationService.update(id, updateData);
      return res.status(200).json(notification);
    } catch (err: any) {
      console.error("[NotificationController][updateById] Error:", err);
      if (err.message.includes("Notification not found"))
        return res.status(404).json({ message: err.message });
      return res.status(500).json({ message: err.message });
    }
  },

  async softDelete(req: Request, res: Response) {
    try {
      const { id } = (await validateInput(IdDto, req.params)).data;

      const force = req.query.force === "true";
      if (force) {
        await NotificationService.remove(id);
        console.warn(
          `[NotificationController][remove] Notification permanently removed: ${id}`
        );

        return res
          .status(200)
          .json({ message: "Notification removed successfully" });
      }

      await NotificationService.softDelete(id);
      console.warn(
        `[NotificationController][softDelete] Notification soft deleted: ${id}`
      );

      return res
        .status(200)
        .json({ message: "Notification soft deleted successfully" });
    } catch (err: any) {
      console.error("[NotificationController][softDelete] Error:", err);
      if (err.message.includes("Notification not found"))
        return res.status(404).json({ message: err.message });
      return res.status(500).json({ message: err.message });
    }
  },

  async restore(req: Request, res: Response) {
    try {
      const { id } = (await validateInput(IdDto, req.params)).data;

      await NotificationService.restore(id);
      console.info(
        `[NotificationController][restore] Notification restored: ${id}`
      );

      return res
        .status(200)
        .json({ message: "Notification restored successfully" });
    } catch (err: any) {
      console.error("[NotificationController][restore] Error:", err);
      if (err.message.includes("Notification not found"))
        return res.status(404).json({ message: err.message });
      return res.status(500).json({ message: err.message });
    }
  },
};
