import type { Request, Response } from "express";
import { ProvinceService } from "../../services/province.service";
import { validateInput } from "../../utils/validation/validateInput";
import { IdDto } from "../../dtos/id.dto";

export const ProvinceController = {
  async getAll(req: Request, res: Response) {
    try {
      const result = await ProvinceService.getAllFiltered({
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 100,
        sortField: (req.query.sortField as string) || "code",
        sortOrder: (req.query.sortOrder as string as "asc" | "desc") || "asc",
        status: (req.query.status as "active" | "deleted" | "all") || "all",
      });

      return res.status(200).json(result);
    } catch (err: any) {
      console.error("[ProvinceController][getAll] Error:", err);
      return res.status(500).json({ message: err.message });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const { id } = (await validateInput(IdDto, req.params)).data;

      const province = await ProvinceService.getById(id);
      return res.status(200).json(province);
    } catch (err: any) {
      console.error("[ProvinceController][getById] Error:", err);

      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });

      if (err.message === "Province not found")
        return res.status(404).json({ message: err.message });

      return res.status(500).json({ message: err.message });
    }
  },

  async softDelete(req: Request, res: Response) {
    try {
      const { id } = (await validateInput(IdDto, req.params)).data;

      const force = req.query.force === "true";

      if (force) {
        await ProvinceService.remove(id);
        console.warn(
          `[ProvinceController][remove] Province permanently removed: ${id}`
        );

        return res.status(200).json({
          message: "Province removed successfully",
        });
      }

      await ProvinceService.softDelete(id);
      console.warn(
        `[ProvinceController][softDelete] Province soft deleted: ${id}`
      );

      return res
        .status(200)
        .json({ message: "Province soft deleted successfully" });
    } catch (err: any) {
      console.error("[ProvinceController][softDelete] Error:", err);

      if (
        err.message === "Province not found" ||
        err.message === "Province already deleted"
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

      await ProvinceService.restore(id);
      console.info(`[ProvinceController][restore] Province restored: ${id}`);

      return res
        .status(200)
        .json({ message: "Province restored successfully" });
    } catch (err: any) {
      console.error("[ProvinceController][restore] Error:", err);

      if (
        err.message === "Province not found" ||
        err.message === "Province is not deleted"
      )
        return res.status(404).json({ message: err.message });

      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });

      return res.status(500).json({ message: err.message });
    }
  },
};
