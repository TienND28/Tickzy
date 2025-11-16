import type { Request, Response } from "express";
import { Types } from "mongoose";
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
      // Only admin or organizer can create events
      const user = req.user;
      if (!user || (user.role !== "admin" && user.role !== "organizer")) {
        return res.status(403).json({ status: false, message: "Only admin or organizer can create events" });
      }

      // Parse nested objects from FormData (Express doesn't parse nested objects automatically)
      // Parse organizer object
      if (!req.body.organizer) {
        req.body.organizer = {};
      }
      if (req.body['organizer[name]']) {
        req.body.organizer.name = req.body['organizer[name]'];
        delete req.body['organizer[name]'];
      }
      if (req.body['organizer[description]']) {
        req.body.organizer.description = req.body['organizer[description]'];
        delete req.body['organizer[description]'];
      }
      // Map organizerLogo to organizer.logo if organizerLogo was uploaded
      if (req.body.organizerLogo) {
        req.body.organizer.logo = req.body.organizerLogo;
        delete req.body.organizerLogo;
      } else if (!req.body.organizer.logo && req.body['organizer[logo]']) {
        req.body.organizer.logo = req.body['organizer[logo]'];
        delete req.body['organizer[logo]'];
      }

      // Parse customVenue object from FormData
      // Check if customVenue fields are present (sent as customVenue[field])
      const hasCustomVenueFields = Object.keys(req.body).some(key => key.startsWith('customVenue['));
      if (hasCustomVenueFields) {
        req.body.customVenue = {};
        
        if (req.body['customVenue[country]']) {
          req.body.customVenue.country = req.body['customVenue[country]'];
          delete req.body['customVenue[country]'];
        }
        if (req.body['customVenue[province]']) {
          req.body.customVenue.province = req.body['customVenue[province]'];
          delete req.body['customVenue[province]'];
        }
        if (req.body['customVenue[district]']) {
          req.body.customVenue.district = req.body['customVenue[district]'];
          delete req.body['customVenue[district]'];
        }
        if (req.body['customVenue[ward]']) {
          req.body.customVenue.ward = req.body['customVenue[ward]'];
          delete req.body['customVenue[ward]'];
        }
        if (req.body['customVenue[street]']) {
          req.body.customVenue.street = req.body['customVenue[street]'];
          delete req.body['customVenue[street]'];
        }
        if (req.body['customVenue[mapUrl]']) {
          req.body.customVenue.mapUrl = req.body['customVenue[mapUrl]'];
          delete req.body['customVenue[mapUrl]'];
        }
        if (req.body['customVenue[lat]']) {
          req.body.customVenue.coordinates = req.body.customVenue.coordinates || {};
          req.body.customVenue.coordinates.lat = parseFloat(req.body['customVenue[lat]']);
          delete req.body['customVenue[lat]'];
        }
        if (req.body['customVenue[lng]']) {
          req.body.customVenue.coordinates = req.body.customVenue.coordinates || {};
          req.body.customVenue.coordinates.lng = parseFloat(req.body['customVenue[lng]']);
          delete req.body['customVenue[lng]'];
        }
      }

      // Parse ticketTypes array
      const ticketTypesKeys = Object.keys(req.body).filter(key => key.startsWith('ticketTypes['));
      if (ticketTypesKeys.length > 0) {
        req.body.ticketTypes = [];
        const ticketIndices = new Set<number>();
        ticketTypesKeys.forEach(key => {
          const match = key.match(/ticketTypes\[(\d+)\]\[(\w+)\]/);
          if (match) {
            const index = parseInt(match[1]);
            const field = match[2];
            ticketIndices.add(index);
            if (!req.body.ticketTypes[index]) {
              req.body.ticketTypes[index] = {};
            }
            let value = req.body[key];
            // Convert price and quantity to numbers
            if (field === 'price') {
              value = parseFloat(value) || 0;
            } else if (field === 'quantity') {
              // Quantity must be an integer
              value = parseInt(value, 10) || 0;
            }
            req.body.ticketTypes[index][field] = value;
            delete req.body[key];
          }
        });
        // Ensure ticketTypes is properly ordered
        req.body.ticketTypes = Array.from(ticketIndices)
          .sort((a, b) => a - b)
          .map(index => req.body.ticketTypes[index]);
      }

      // Parse date strings to Date objects
      if (req.body.startTime && typeof req.body.startTime === 'string') {
        req.body.startTime = new Date(req.body.startTime);
      }
      if (req.body.endTime && typeof req.body.endTime === 'string') {
        req.body.endTime = new Date(req.body.endTime);
      }

      const { data } = await validateInput(CreateEventDto, req);

      // Validate venue or customVenue is provided
      if (!data.venue && !data.customVenue) {
        return res.status(400).json({ status: false, message: "Either venue or customVenue must be provided" });
      }
      
      // Validate customVenue has required fields if provided
      if (data.customVenue) {
        if (!data.customVenue.country || !data.customVenue.province || !data.customVenue.street) {
          return res.status(400).json({ 
            status: false, 
            message: "customVenue must have country, province, and street fields" 
          });
        }
      }
      
      // Validate time
      const startTime = new Date(data.startTime);
      const endTime = new Date(data.endTime);
      const now = new Date();
      
      if (endTime <= startTime) {
        return res.status(400).json({ status: false, message: "endTime must be after startTime" });
      }
      
      // Validate startTime is in the future (allow 1 minute buffer for processing time)
      const oneMinuteFromNow = new Date(now.getTime() + 60000);
      if (startTime <= oneMinuteFromNow) {
        return res.status(400).json({ 
          status: false, 
          message: "startTime must be at least 1 minute in the future" 
        });
      }
      
      // Validate ticket types
      if (!data.ticketTypes || data.ticketTypes.length === 0) {
        return res.status(400).json({ 
          status: false, 
          message: "At least one ticket type is required" 
        });
      }
      
      // Validate each ticket type
      for (const ticket of data.ticketTypes) {
        if (!ticket.name || ticket.name.trim() === '') {
          return res.status(400).json({ 
            status: false, 
            message: "Ticket name is required" 
          });
        }
        if (ticket.price < 0) {
          return res.status(400).json({ 
            status: false, 
            message: "Ticket price must be non-negative" 
          });
        }
        if (ticket.quantity <= 0 || !Number.isInteger(ticket.quantity)) {
          return res.status(400).json({ 
            status: false, 
            message: "Ticket quantity must be a positive integer" 
          });
        }
      }

      // Attach organizerId


  // Ensure organizerId is ObjectId for service, but keep as string for DTO
  (data as any).organizerId = new Types.ObjectId(user._id);

      // If organizer, create approval record
      if (user.role === "organizer") {
        const approvalInfo = await EventService.createWithApproval(data as any, new Types.ObjectId(user._id));
        return res.status(201).json({ status: true, message: "Event created and pending admin approval", data: approvalInfo });
      }

      (data as any).isPublished = true;
      const newEvent = await EventService.create(data as any);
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

      // Convert organizerId to ObjectId if present
      if (data.organizerId && typeof data.organizerId === "string") {
        (data as any).organizerId = new Types.ObjectId(data.organizerId);
      }

  const updated = await EventService.update(req.params.id, data as any);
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
