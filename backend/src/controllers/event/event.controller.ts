import type { Request, Response } from "express";
import { EventService } from "../../services/event.service";
import { validateInput } from "../../utils/validation/validateInput";
import { CreateEventDto, UpdateEventDto } from "../../dtos/event.dto";

export const EventController = {
  async getAll(_req: Request, res: Response) {
    try {
      const events = await EventService.getAll();
      return res.status(200).json({
        status: true,
        message: "Fetched all events successfully",
        data: events,
      });
    } catch (err: any) {
      return res.status(500).json({
        status: false,
        message: "Failed to fetch events",
        details: err.message,
      });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const event = await EventService.getById(req.params.id);
      if (!event) {
        return res.status(404).json({ status: false, message: "Event not found" });
      }
      return res.status(200).json({ status: true, message: "Event retrieved", data: event });
    } catch (err: any) {
      return res.status(400).json({ status: false, message: "Invalid event ID", details: err.message });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const { data } = await validateInput(CreateEventDto, req);

      if (!data.venue && !data.customVenue) {
        return res.status(400).json({ status: false, message: "Either venue or customVenue must be provided" });
      }
      if (new Date(data.endTime) <= new Date(data.startTime)) {
        return res.status(400).json({ status: false, message: "endTime must be after startTime" });
      }

      const newEvent = await EventService.create(data);
      return res.status(201).json({ status: true, message: "Event created successfully", data: newEvent });
    } catch (err: any) {
      return res.status(400).json({
        status: false,
        message: "Validation failed or creation error",
        details: err.details || err.message,
      });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const { data } = await validateInput(UpdateEventDto, req);

      if (data.startTime && data.endTime && new Date(data.endTime) <= new Date(data.startTime)) {
        return res.status(400).json({ status: false, message: "endTime must be after startTime" });
      }

      if (data.venue === undefined && data.customVenue === undefined) {
        return res.status(400).json({ status: false, message: "Either venue or customVenue must be provided" });
      }

      const updated = await EventService.update(req.params.id, data);
      if (!updated) return res.status(404).json({ status: false, message: "Event not found" });

      return res.status(200).json({ status: true, message: "Event updated successfully", data: updated });
    } catch (err: any) {
      return res.status(400).json({ status: false, message: "Validation failed or update error", details: err.details || err.message });
    }
  },

  async remove(req: Request, res: Response) {
    try {
      const deleted = await EventService.remove(req.params.id);
      if (!deleted) return res.status(404).json({ status: false, message: "Event not found" });
      return res.status(200).json({ status: true, message: "Event deleted successfully" });
    } catch (err: any) {
      return res.status(400).json({ status: false, message: "Deletion failed", details: err.message });
    }
  },

  async search(req: Request, res: Response) {
    try {
      const keyword = req.query.q as string;
      const results = await EventService.searchByName(keyword || "");
      return res.status(200).json({ status: true, message: "Search completed", data: results });
    } catch (err: any) {
      return res.status(400).json({ status: false, message: "Search failed", details: err.message });
    }
  },
};
