import type { Request, Response } from "express";
import { EventService } from "../../services/event.service";
import { EventApproval } from "../../models/eventApproval.model";

export const AdminEventController = {
  async getAll(req: Request, res: Response) {
    try {
      // Filters: status, keyword, date range
      const {
        status,
        q,
        startDate,
        endDate,
        page = 1,
        limit = 20,
      } = req.query;
      const filter: any = {};
      if (status) {
        // Join with EventApproval
        filter["approval.status"] = status;
      }
      if (q) {
        filter["event.name"] = { $regex: q, $options: "i" };
      }
      if (startDate || endDate) {
        filter["event.startTime"] = {};
        if (startDate) filter["event.startTime"].$gte = new Date(startDate as string);
        if (endDate) filter["event.startTime"].$lte = new Date(endDate as string);
      }
      // Aggregate join Event + EventApproval
      const events = await EventApproval.aggregate([
        {
          $lookup: {
            from: "events",
            localField: "eventId",
            foreignField: "_id",
            as: "event",
          },
        },
        { $unwind: "$event" },
        { $match: filter },
        { $sort: { "event.createdAt": -1 } },
        { $skip: (Number(page) - 1) * Number(limit) },
        { $limit: Number(limit) },
      ]);
      return res.json({ success: true, data: events });
    } catch (error: any) {
      return res.status(500).json({ success: false, message: "Server error", error: error.message });
    }
  },
};
