import type { Request, Response } from "express";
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
        timeStatus, // upcoming, ongoing, past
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

      if (timeStatus) {
        const now = new Date();
        if (timeStatus === 'upcoming') {
          filter["event.startTime"] = { $gt: now };
        } else if (timeStatus === 'past') {
          filter["event.endTime"] = { $lt: now };
        } else if (timeStatus === 'ongoing') {
          filter["event.startTime"] = { $lte: now };
          filter["event.endTime"] = { $gte: now };
        }
      } else if (startDate || endDate) {
        filter["event.startTime"] = {};
        if (startDate) filter["event.startTime"].$gte = new Date(startDate as string);
        if (endDate) filter["event.startTime"].$lte = new Date(endDate as string);
      }
      // Aggregate join Event + EventApproval
      const facet = await EventApproval.aggregate([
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
        {
          $facet: {
            data: [
              { $sort: { "event.createdAt": -1 } },
              { $skip: (Number(page) - 1) * Number(limit) },
              { $limit: Number(limit) },
            ],
            totalCount: [
              { $count: "count" }
            ]
          }
        }
      ]);

      const events = facet[0].data;
      const total = facet[0].totalCount[0] ? facet[0].totalCount[0].count : 0;

      return res.json({
        success: true,
        data: events,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          totalPages: Math.ceil(total / Number(limit))
        }
      });
    } catch (error: any) {
      return res.status(500).json({ success: false, message: "Server error", error: error.message });
    }
  },
};
