import type { Request, Response } from "express";
import { VenueService } from "../../services/venue.service";
import { validateInput } from "../../utils/validation/validateInput";
import { CreateVenueDto, UpdateVenueDto } from "../../dtos/venue.dto";

export const VenueController = {
  async getAll(_req: Request, res: Response) {
    try {
      const venues = await VenueService.getAll();
      return res.status(200).json({
        status: true,
        message: "Fetched all venues successfully",
        data: venues,
      });
    } catch (err: any) {
      return res.status(500).json({
        status: false,
        message: "Failed to fetch venues",
        details: err.message,
      });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const venue = await VenueService.getById(req.params.id);
      if (!venue) {
        return res.status(404).json({
          status: false,
          message: "Venue not found",
        });
      }
      return res.status(200).json({
        status: true,
        message: "Venue retrieved successfully",
        data: venue,
      });
    } catch (err: any) {
      return res.status(400).json({
        status: false,
        message: "Invalid venue ID",
        details: err.message,
      });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const { data } = await validateInput(CreateVenueDto, req);
      const newVenue = await VenueService.create(data);
      return res.status(201).json({
        status: true,
        message: "Venue created successfully",
        data: newVenue,
      });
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
      const { data } = await validateInput(UpdateVenueDto, req);
      const updated = await VenueService.update(req.params.id, data);
      if (!updated) {
        return res.status(404).json({
          status: false,
          message: "Venue not found",
        });
      }
      return res.status(200).json({
        status: true,
        message: "Venue updated successfully",
        data: updated,
      });
    } catch (err: any) {
      return res.status(400).json({
        status: false,
        message: "Validation failed or update error",
        details: err.details || err.message,
      });
    }
  },

  async remove(req: Request, res: Response) {
    try {
      const deleted = await VenueService.remove(req.params.id);
      if (!deleted) {
        return res.status(404).json({
          status: false,
          message: "Venue not found",
        });
      }
      return res.status(200).json({
        status: true,
        message: "Venue deleted successfully",
      });
    } catch (err: any) {
      return res.status(400).json({
        status: false,
        message: "Deletion failed",
        details: err.message,
      });
    }
  },
};
