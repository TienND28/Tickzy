import type { Request, Response } from "express";
import { EventTypeService } from "../../services/eventType.service";
import { CreateEventTypeDto, UpdateEventTypeDto } from "../../dtos/eventType.dto";

export const EventTypeController = {
  async getAll(_req: Request, res: Response) {
    const types = await EventTypeService.getAll(true);
    res.status(200).json(types);
  },

  async getById(req: Request, res: Response) {
    const type = await EventTypeService.getById(req.params.id);
    if (!type) return res.status(404).json({ message: "EventType not found" });
    res.status(200).json(type);
  },

  async search(req: Request, res: Response) {
    const { q } = req.query;
    if (!q || typeof q !== "string") return res.status(400).json({ message: "Query missing" });
    const result = await EventTypeService.search(q);
    res.status(200).json(result);
  },

  async create(req: Request, res: Response) {
    const dto: CreateEventTypeDto = req.body;
    const created = await EventTypeService.create(dto);
    res.status(201).json(created);
  },

  async update(req: Request, res: Response) {
    const dto: UpdateEventTypeDto = req.body;
    const updated = await EventTypeService.update(req.params.id, dto);
    if (!updated) return res.status(404).json({ message: "EventType not found" });
    res.status(200).json(updated);
  },

  async remove(req: Request, res: Response) {
    const removed = await EventTypeService.remove(req.params.id);
    if (!removed) return res.status(404).json({ message: "EventType not found" });
    res.status(200).json({ message: "Deleted successfully" });
  },
};
