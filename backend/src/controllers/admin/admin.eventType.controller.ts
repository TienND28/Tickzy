import type { Request, Response } from "express";
import { EventTypeService } from "../../services/eventType.service.ts";
import { validateInput } from "../../utils/validation/validateInput";
import { CreateEventTypeDto, UpdateEventTypeDto } from "../../dtos/eventType.dto.ts";

export const AdminEventTypeController = {
  async getAll(req: Request, res: Response) {
    try {
      const includeInactive = req.query.includeInactive === "true";
      const types = await EventTypeService.getAll(!includeInactive);
      return res.json({ success: true, data: types, message: "Fetched event types" });
    } catch (error: any) {
      return res.status(500).json({ success: false, message: "Server error", error: error.message });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const type = await EventTypeService.getById(req.params.id);
      if (!type) return res.status(404).json({ success: false, message: "Event type not found" });
      return res.json({ success: true, data: type });
    } catch (error: any) {
      return res.status(500).json({ success: false, message: "Server error", error: error.message });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const { data } = await validateInput(CreateEventTypeDto, req);
      const created = await EventTypeService.create({ name: data.name, description: data.description });
      return res.status(201).json({ success: true, data: created, message: "Event type created" });
    } catch (error: any) {
      const details: string[] = (error && (error as any).details) || [error?.message || "Cannot create event type"];
      return res.status(400).json({ success: false, message: "Cannot create event type", errors: details });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const { data } = await validateInput(UpdateEventTypeDto, req);
      const updated = await EventTypeService.update(req.params.id, data as any);
      if (!updated) return res.status(404).json({ success: false, message: "Event type not found" });
      return res.json({ success: true, data: updated, message: "Event type updated" });
    } catch (error: any) {
      const details: string[] = (error && (error as any).details) || [error?.message || "Cannot update event type"];
      return res.status(400).json({ success: false, message: "Cannot update event type", errors: details });
    }
  },

  async deactivate(req: Request, res: Response) {
    try {
      const deactivated = await EventTypeService.deactivate(req.params.id);
      if (!deactivated) return res.status(404).json({ success: false, message: "Event type not found" });
      return res.json({ success: true, data: deactivated, message: "Event type deactivated" });
    } catch (error: any) {
      return res.status(400).json({ success: false, message: "Cannot deactivate event type", error: error.message });
    }
  },
};
