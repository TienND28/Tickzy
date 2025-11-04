import type { Request, Response } from "express";
import { EventTypeService } from "../services/eventType.service.ts";

export const EventTypeController = {
  async getAll(req: Request, res: Response) {
    try {
      const types = await EventTypeService.getAll(true);
      return res.json({ success: true, data: types });
    } catch (error: any) {
      return res.status(500).json({ success: false, message: "Server error", error: error.message });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const type = await EventTypeService.getById(req.params.id);
      if (!type || type.isActive === false) return res.status(404).json({ success: false, message: "Event type not found" });
      return res.json({ success: true, data: type });
    } catch (error: any) {
      return res.status(500).json({ success: false, message: "Server error", error: error.message });
    }
  },
};
