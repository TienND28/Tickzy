import type { Request, Response } from "express";
import { DistrictService } from "../../services/district.service";
import { IdDto } from "../../dtos/id.dto";
import { validateInput } from "../../utils/validation/validateInput";

export const DistrictController = {
  async getAll(req: Request, res: Response) {
    try {
      const result = await DistrictService.getAllFiltered({
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 100,
        sortField: (req.query.sortField as string) || "code",
        sortOrder: (req.query.sortOrder as string as "asc" | "desc") || "asc",
        status: (req.query.status as "active" | "deleted" | "all") || "all",
      });

      return res.status(200).json(result);
    } catch (err: any) {
      console.error("[DistrictController][getAll] Error:", err);
      return res.status(500).json({ message: err.message });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const { id } = (await validateInput(IdDto, req.params)).data;

      const district = await DistrictService.getById(id);
      return res.status(200).json(district);
    } catch (err: any) {
      console.error("[DistrictController][getById] Error:", err);

      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });

      if (err.message === "District not found")
        return res.status(404).json({ message: err.message });

      return res.status(500).json({ message: err.message });
    }
  },

  async getByProvince(req: Request, res: Response) {
    try {
      const { id } = (await validateInput(IdDto, req.params)).data;

      const districts = await DistrictService.getByProvince(id);
      return res.status(200).json(districts);
    } catch (err: any) {
      console.error("[DistrictController][getByProvince] Error:", err);

      if (err.message === "Province not found")
        return res.status(404).json({ message: err.message });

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
        await DistrictService.remove(id);
        console.warn(
          `[DistrictController][remove] District permanently removed: ${id}`
        );

        return res.status(200).json({
          message: "District removed successfully",
        });
      }

      await DistrictService.softDelete(id);
      console.warn(
        `[DistrictController][softDelete] District soft deleted: ${id}`
      );

      return res
        .status(200)
        .json({ message: "District soft deleted successfully" });
    } catch (err: any) {
      console.error("[DistrictController][softDelete] Error:", err);

      if (
        err.message === "District not found" ||
        err.message === "District already deleted"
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

      await DistrictService.restore(id);
      console.info(`[DistrictController][restore] District restored: ${id}`);

      return res
        .status(200)
        .json({ message: "District restored successfully" });
    } catch (err: any) {
      console.error("[DistrictController][restore] Error:", err);

      if (
        err.message === "District not found" ||
        err.message === "District is not deleted"
      )
        return res.status(404).json({ message: err.message });

      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });

      return res.status(500).json({ message: err.message });
    }
  },
};
