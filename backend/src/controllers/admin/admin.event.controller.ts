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
      // Aggregate join Event + EventApproval with populated venue and organizer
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
        // ⚡ POPULATE VENUE - Eliminates N+1 queries
        {
          $lookup: {
            from: "venues",
            localField: "event.venue",
            foreignField: "_id",
            as: "event.venue",
          },
        },
        {
          $unwind: {
            path: "$event.venue",
            preserveNullAndEmptyArrays: true, // Keep events without venue
          },
        },
        // ⚡ POPULATE ORGANIZER - Eliminates N+1 queries
        {
          $lookup: {
            from: "users",
            localField: "event.organizerId",
            foreignField: "_id",
            as: "event.organizer",
          },
        },
        {
          $unwind: {
            path: "$event.organizer",
            preserveNullAndEmptyArrays: true, // Keep events without organizer
          },
        },
        // ⚡ POPULATE EVENT TYPE - Bonus optimization
        {
          $lookup: {
            from: "eventtypes",
            localField: "event.eventType",
            foreignField: "_id",
            as: "event.eventType",
          },
        },
        {
          $unwind: {
            path: "$event.eventType",
            preserveNullAndEmptyArrays: true, // Keep events without eventType
          },
        },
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
