import type { Request, Response } from "express";
import { VenueService } from "../../services/venue.service";
import { validateInput } from "../../utils/validation/validateInput";
import { IdDto } from "../../dtos/id.dto";
import { CreateVenueDto, UpdateVenueDto } from "../../dtos/venue.dto";

export const VenueController = {
  async getAll(req: Request, res: Response) {
    try {
      const result = await VenueService.getAllFiltered({
      page: parseInt(req.query.page as string) || 1,
      limit: parseInt(req.query.limit as string) || 20,
      sortField: (req.query.sortField as string) || "name",
      sortOrder: (req.query.sortOrder as string) as "asc" | "desc" || "asc",
      status: (req.query.status as "active" | "deleted" | "all") || "all",
      province: req.query.province as string,
      district: req.query.district as string,
      ward: req.query.ward as string,
    });

    return res.status(200).json(result);
    } catch (err: any) {
       console.error("[VenueController][getAll] Error:", err);
      return res.status(500).json({ message: err.message });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const { id } = (await validateInput(IdDto, req.params)).data;
      const venue = await VenueService.getById(id);
      return res.status(200).json(venue);
    } catch (err: any) {
      console.error("[VenueController][getById] Error:", err);
      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });
      if (err.message === "Venue not found")
        return res.status(404).json({ message: err.message });
      return res.status(500).json({ message: err.message });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const { data } = await validateInput(CreateVenueDto, req.body);

      const venue = await VenueService.create(data);
      console.info(`[VenueController][create] New venue created: ${venue.id}`);

      return res.status(201).json(venue);
    } catch (err: any) {
      console.error("[VenueController][create] Error:", err);
      if (
        err.message === "Province not found" ||
        err.message === "District does not belong to this province" ||
        err.message === "Ward does not belong to this district" ||
        err.message.includes("Validation failed")
      )
        return res.status(400).json({ message: err.message });

      return res.status(500).json({ message: err.message });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const { id } = (await validateInput(IdDto, req.params)).data;
      const { data } = await validateInput(UpdateVenueDto, req.body);

      const venue = await VenueService.update(id, data);
      console.info(`[VenueController][update] Venue updated: ${venue.id}`);

      return res.status(200).json(venue);
    } catch (err: any) {
      console.error("[VenueController][update] Error:", err);
      if (err.message === "Venue not found")
        return res.status(404).json({ message: err.message });

      if (
        err.message === "Province not found" ||
        err.message === "District does not belong to this province" ||
        err.message === "Ward does not belong to this district" ||
        err.message.includes("Validation failed")
      )
        return res.status(400).json({ message: err.message });

      return res.status(500).json({ message: err.message });
    }
  },

  async softDelete(req: Request, res: Response) {
    try {
      const { id } = (await validateInput(IdDto, req.params)).data;

      const force = req.query.force === "true";
      if (force) {
        await VenueService.remove(id);
        console.warn(`[VenueController][remove] Venue permanently removed: ${id}`);

        return res.status(200).json({ message: "Venue removed successfully" });
      }

      await VenueService.softDelete(id);
      console.warn(`[VenueController][softDelete] Venue soft deleted: ${id}`);

      return res
        .status(200)
        .json({ message: "Venue soft deleted successfully" });
    } catch (err: any) {
      console.error("[VenueController][softDelete] Error:", err);
      if (
        err.message === "Venue not found" ||
        err.message === "Venue already deleted"
      )
        return res.status(404).json({ message: err.message });

      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });

      return res.status(500).json({ message: err.message });
    }
  },

  async restore(req: Request, res: Response) {
    try {
      const { id } = (await validateInput(IdDto, req.params)).data;

      await VenueService.restore(id);
      console.info(`[VenueController][restore] Venue restored: ${id}`);

      return res.status(200).json({ message: "Venue restored successfully" });
    } catch (err: any) {
      console.error("[VenueController][restore] Error:", err);
      if (
        err.message === "Venue not found" ||
        err.message === "Venue is not deleted"
      )
        return res.status(404).json({ message: err.message });

      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });

      return res.status(500).json({ message: err.message });
    }
  },
};
