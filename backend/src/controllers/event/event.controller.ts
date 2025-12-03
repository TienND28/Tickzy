import type { Request, Response } from "express";
import { Types } from "mongoose";
import { EventService } from "../../services/event.service";
import { UserService } from "../../services/user.service";
import { validateInput } from "../../utils/validation/validateInput";
import { CreateEventDto, UpdateEventDto } from "../../dtos/event.dto";

export const EventController = {
  async getAll(req: Request, res: Response) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const sort = req.query.sort as string;

      const result = await EventService.getAll({ page, limit, sort });

      return res.status(200).json({
        status: true,
        message: "Fetched all events successfully",
        data: result.data,
        pagination: result.pagination,
      });
    } catch (err: any) {
      return res.status(500).json({
        status: false,
        message: "Failed to fetch events",
        details: err.message,
      });
    }
  },

  async getMine(req: Request, res: Response) {
    try {
      const user = req.user;
      if (!user || (user.role !== "admin" && user.role !== "organizer")) {
        return res.status(403).json({
          status: false,
          message: "Only admin or organizer can view their own events",
        });
      }

      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const result = await EventService.getByOrganizer(new Types.ObjectId(user._id), { page, limit });

      return res.status(200).json({
        status: true,
        message: "Fetched organizer events successfully",
        data: result.data,
        pagination: result.pagination,
      });
    } catch (err: any) {
      return res.status(500).json({
        status: false,
        message: "Failed to fetch organizer events",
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
      const user = req.user;
      if (!user) {
        return res.status(401).json({
          status: false,
          message: "Authentication required",
        });
      }

      // Auto-upgrade attendee to organizer when creating event
      if (user.role === "attendee") {
        await UserService.updateRole(user._id, "organizer");
        user.role = "organizer"; // Update in-memory user object
      }

      if (typeof req.body.ticketTypes === "string") {
        try {
          const parsed = JSON.parse(req.body.ticketTypes);
          if (Array.isArray(parsed)) {
            req.body.ticketTypes = parsed;
          }
        } catch (parseErr) {
          console.error("JSON parse ticketTypes error:", parseErr);
        }
      }

      if (typeof req.body.customVenue === "string") {
        try {
          const parsed = JSON.parse(req.body.customVenue);
          if (parsed && typeof parsed === "object") {
            req.body.customVenue = parsed;
          }
        } catch (parseErr) {
          console.error("JSON parse customVenue error:", parseErr);
        }
      }

      // Debug: Log request body để kiểm tra dữ liệu
      console.log('[EventController] Received request body:', JSON.stringify(req.body, null, 2));
      console.log('[EventController] Request files:', req.files);

      // Map ticketTypeImages to ticketTypes if present
      if (req.body.ticketTypeImages && Array.isArray(req.body.ticketTypeImages) && Array.isArray(req.body.ticketTypes)) {
        req.body.ticketTypeImages.forEach((url: string, index: number) => {
          if (req.body.ticketTypes[index]) {
            req.body.ticketTypes[index].image = url;
          }
        });
      }

      const { data } = await validateInput(CreateEventDto, req.body);

      if (data.ticketSaleStartDate && data.ticketSaleEndDate && new Date(data.ticketSaleEndDate) <= new Date(data.ticketSaleStartDate)) {
        return res.status(400).json({ status: false, message: "ticketSaleEndDate must be after ticketSaleStartDate" });
      }

      // Attach organizerId
      const saveAsDraft = Boolean((data as any).saveAsDraft);
      delete (data as any).saveAsDraft;

      // Ensure organizerId is ObjectId for service, but keep as string for DTO
      (data as any).organizerId = new Types.ObjectId(user._id);

      // If organizer, create approval record
      if (user.role === "organizer") {
        if (saveAsDraft) {
          const draftEvent = await EventService.createDraft(data as any);
          return res
            .status(201)
            .json({ status: true, message: "Event draft saved successfully", data: draftEvent });
        }
        const approvalInfo = await EventService.createWithApproval(data as any, new Types.ObjectId(user._id));
        return res.status(201).json({ status: true, message: "Event created and pending admin approval", data: approvalInfo });
      }

      (data as any).isPublished = true;
      const newEvent = await EventService.create(data as any);
      return res.status(201).json({ status: true, message: "Event created successfully", data: newEvent });
    } catch (err: any) {
      console.error('[EventController] Create event error:', err);
      console.error('[EventController] Error details:', err.details);
      console.error('[EventController] Request body was:', JSON.stringify(req.body, null, 2));

      return res.status(400).json({
        status: false,
        message: "Validation failed or creation error",
        details: err.details || err.message,
      });
    }
  },

  async update(req: Request, res: Response) {
    try {
      if (typeof req.body.ticketTypes === "string") {
        try {
          const parsed = JSON.parse(req.body.ticketTypes);
          if (Array.isArray(parsed)) {
            req.body.ticketTypes = parsed;
          }
        } catch (parseErr) {
          console.error("JSON parse ticketTypes error:", parseErr);
        }
      }

      if (typeof req.body.customVenue === "string") {
        try {
          const parsed = JSON.parse(req.body.customVenue);
          if (parsed && typeof parsed === "object") {
            req.body.customVenue = parsed;
          }
        } catch (parseErr) {
          console.error("JSON parse customVenue error:", parseErr);
        }
      }

      // Map ticketTypeImages to ticketTypes if present
      if (req.body.ticketTypeImages && Array.isArray(req.body.ticketTypeImages) && Array.isArray(req.body.ticketTypes)) {
        req.body.ticketTypeImages.forEach((url: string, index: number) => {
          if (req.body.ticketTypes[index]) {
            req.body.ticketTypes[index].image = url;
          }
        });
      }

      const { data } = await validateInput(UpdateEventDto, req.body);

      console.log('[EventController.update] Validated data:', {
        hasEventImage: !!data.eventImage,
        hasCoverImage: !!data.coverImage,
        hasLogoOrganization: !!data.logoOrganization,
        eventImage: data.eventImage,
        coverImage: data.coverImage,
        logoOrganization: data.logoOrganization
      });

      if (data.startTime && data.endTime && new Date(data.endTime) <= new Date(data.startTime)) {
        return res.status(400).json({ status: false, message: "endTime must be after startTime" });
      }

      if (data.ticketSaleStartDate && data.ticketSaleEndDate && new Date(data.ticketSaleEndDate) <= new Date(data.ticketSaleStartDate)) {
        return res.status(400).json({ status: false, message: "ticketSaleEndDate must be after ticketSaleStartDate" });
      }

      // Convert organizerId to ObjectId if present
      if (data.organizerId && typeof data.organizerId === "string") {
        (data as any).organizerId = new Types.ObjectId(data.organizerId);
      }

      const updated = await EventService.update(req.params.id, data as any);
      if (!updated) return res.status(404).json({ status: false, message: "Event not found" });

      console.log('[EventController.update] Event updated successfully');
      console.log('[EventController.update] Updated event images:', {
        eventImage: updated.eventImage,
        coverImage: updated.coverImage,
        logoOrganization: updated.logoOrganization
      });

      return res.status(200).json({ status: true, message: "Event updated successfully", data: updated });
    } catch (err: any) {
      console.error('[EventController.update] Error:', err.message);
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
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;

      const result = await EventService.searchByName(keyword || "", { page, limit });

      return res.status(200).json({
        status: true,
        message: "Search completed",
        data: result.data,
        pagination: result.pagination
      });
    } catch (err: any) {
      return res.status(400).json({ status: false, message: "Search failed", details: err.message });
    }
  },

  async submitForApproval(req: Request, res: Response) {
    try {
      const user = req.user;
      if (!user || user.role !== "organizer") {
        return res.status(403).json({ status: false, message: "Only organizers can submit events for approval" });
      }

      const eventId = req.params.id;
      const result = await EventService.submitForApproval(eventId, new Types.ObjectId(user._id));

      return res.status(200).json({
        status: true,
        message: "Event submitted for admin approval",
        data: result,
      });
    } catch (err: any) {
      return res.status(400).json({
        status: false,
        message: "Failed to submit event for approval",
        details: err.message,
      });
    }
  },

  async getTicketTypes(req: Request, res: Response) {
    try {
      const eventId = req.params.id;
      const result = await EventService.getTicketTypes(eventId);

      return res.status(200).json({
        status: true,
        message: "Ticket types retrieved successfully",
        data: result,
      });
    } catch (err: any) {
      return res.status(404).json({
        status: false,
        message: "Failed to get ticket types",
        details: err.message,
      });
    }
  },
};
