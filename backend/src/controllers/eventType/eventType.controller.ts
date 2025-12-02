// Re-export the consolidated controller to avoid duplicate implementations.
import type { Request, Response } from "express";
import { EventTypeService } from "../../services/eventType.service";

export const EventTypeController = {
	async getAll(_req: Request, res: Response) {
		try {
			const types = await EventTypeService.getAll();
			return res.status(200).json({ success: true, data: types });
		} catch (error: any) {
			return res.status(500).json({ success: false, message: "Server error", error: error.message });
		}
	},

	async getById(req: Request, res: Response) {
		try {
			const type = await EventTypeService.getById(req.params.id);
			if (!type || type.isActive === false) return res.status(404).json({ success: false, message: "Event type not found" });
			return res.status(200).json({ success: true, data: type });
		} catch (error: any) {
			return res.status(400).json({ success: false, message: "Invalid id or server error", error: error.message });
		}
	},

	async search(req: Request, res: Response) {
		try {
			const { q } = req.query;
			if (!q || typeof q !== "string") return res.status(400).json({ success: false, message: "Query missing" });
			const result = await EventTypeService.search(q);
			return res.status(200).json({ success: true, data: result });
		} catch (error: any) {
			return res.status(500).json({ success: false, message: "Search failed", error: error.message });
		}
	},
	// Public controller (read-only). Create/update/delete are handled by admin controller.
};
