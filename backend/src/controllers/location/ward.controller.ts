import type { Request, Response } from "express";
import { WardService } from "../../services/ward.service";
import { IdDto } from "../../dtos/id.dto";
import { validateInput } from "../../utils/validation/validateInput";

export const WardController = {
  async getAll(req: Request, res: Response) {
    try {
      const result = await WardService.getAllFiltered({
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 100,
        sortField: (req.query.sortField as string) || "code",
        sortOrder: (req.query.sortOrder as string as "asc" | "desc") || "asc",
        status: (req.query.status as "active" | "deleted" | "all") || "all",
      });

      return res.status(200).json(result);
    } catch (err: any) {
      console.error("[WardController][getAll] Error:", err);
      return res.status(500).json({ message: err.message });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const { id } = (await validateInput(IdDto, req.params)).data;

      const ward = await WardService.getById(id);
      return res.status(200).json(ward);
    } catch (err: any) {
      console.error("[WardController][getById] Error:", err);

      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });

      if (err.message === "Ward not found")
        return res.status(404).json({ message: err.message });

      return res.status(500).json({ message: err.message });
    }
  },

  async getByDistrict(req: Request, res: Response) {
    try {
      const { id } = (await validateInput(IdDto, req.params)).data;

      const wards = await WardService.getByDistrict(id);
      if (!wards || wards.length === 0)
        return res
          .status(404)
          .json({ message: "District not found or has no wards" });

      return res.status(200).json(wards);
    } catch (err: any) {
      console.error("[WardController][getByDistrict] Error:", err);

      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });

      return res.status(500).json({ message: err.message });
    }
  },

  async softDelete(req: Request, res: Response) {
    try {
      const { id } = (await validateInput(IdDto, req.params)).data;
      const force = req.query.force === "true";

      if (force) {
        await WardService.remove(id);
        console.warn(`[WardController][remove] Ward permanently removed: ${id}`);

        return res.status(200).json({ message: "Ward removed successfully" });
      }

      await WardService.softDelete(id);
      console.warn(`[WardController][softDelete] Ward soft deleted: ${id}`);

      return res
        .status(200)
        .json({ message: "Ward soft deleted successfully" });
    } catch (err: any) {
      console.error("[WardController][softDelete] Error:", err);

      if (
        err.message === "Ward not found" ||
        err.message === "Ward already deleted"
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

      await WardService.restore(id);
      console.info(`[WardController][restore] Ward restored: ${id}`);

      return res
        .status(200)
        .json({ message: "Ward restored successfully" });
    } catch (err: any) {
      console.error("[WardController][restore] Error:", err);

      if (
        err.message === "Ward not found" ||
        err.message === "Ward is not deleted"
      )
        return res.status(404).json({ message: err.message });

      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });

      return res.status(500).json({ message: err.message });
    }
  },
};
