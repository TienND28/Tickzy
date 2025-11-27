import type { Request, Response } from "express";
import { FeedbackService } from "../services/feedback.service";

export const FeedbackController = {
  async getEvents(req: Request, res: Response) {
    try {
      const userId = req.user?._id;

      if (!userId) {
        return res.status(401).json({
          status: false,
          message: "Unauthorized",
        });
      }

      const events = await FeedbackService.getEventsForFeedback(String(userId));

      return res.status(200).json({
        status: true,
        message: "Events retrieved successfully",
        data: events,
      });
    } catch (error: any) {
      console.error("Get events for feedback error:", error);
      return res.status(400).json({
        status: false,
        message: error.message || "Failed to get events",
      });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const userId = req.user?._id;

      if (!userId) {
        return res.status(401).json({
          status: false,
          message: "Unauthorized",
        });
      }

      const { eventId } = req.params;
      if (!eventId || typeof eventId !== "string") {
        return res.status(400).json({
          status: false,
          message: "Event ID is required",
        });
      }

      const { comment } = req.body;

      if (!comment || typeof comment !== "string") {
        return res.status(400).json({
          status: false,
          message: "Comment is required",
        });
      }

      const tagsInput = req.body.tags;
      let tags: string[] = [];
      if (Array.isArray(tagsInput)) {
        tags = tagsInput;
      } else if (typeof tagsInput === "string") {
        try {
          const parsed = JSON.parse(tagsInput);
          tags = Array.isArray(parsed)
            ? parsed
            : tagsInput
                .split(",")
                .map((tag) => tag.trim())
                .filter(Boolean);
        } catch {
          tags = tagsInput
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean);
        }
      }

      const imagesInput = req.body.images;
      const images = Array.isArray(imagesInput)
        ? imagesInput
        : imagesInput
        ? [imagesInput]
        : [];

      const feedback = await FeedbackService.createFeedback({
        userId: String(userId),
        eventId: eventId.trim(),
        comment: comment.trim(),
        tags,
        images,
      });

      return res.status(201).json({
        status: true,
        message: "Feedback created successfully",
        data: feedback,
      });
    } catch (error: any) {
      console.error("Create feedback error:", error);
      return res.status(400).json({
        status: false,
        message: error.message || "Failed to create feedback",
        details: error.details || undefined,
      });
    }
  },

  async getByEvent(req: Request, res: Response) {
    try {
      const { eventId } = req.params;

      if (!eventId) {
        return res.status(400).json({
          status: false,
          message: "Event ID is required",
        });
      }

      const feedbacks = await FeedbackService.getFeedbackByEvent(eventId);

      return res.status(200).json({
        status: true,
        message: "Feedbacks retrieved successfully",
        data: feedbacks,
      });
    } catch (error: any) {
      console.error("Get feedbacks by event error:", error);
      return res.status(400).json({
        status: false,
        message: error.message || "Failed to get feedbacks",
      });
    }
  },

  async getByUser(req: Request, res: Response) {
    try {
      const userId = req.user?._id;

      if (!userId) {
        return res.status(401).json({
          status: false,
          message: "Unauthorized",
        });
      }

      const feedbacks = await FeedbackService.getFeedbackByUser(String(userId));

      return res.status(200).json({
        status: true,
        message: "Feedbacks retrieved successfully",
        data: feedbacks,
      });
    } catch (error: any) {
      console.error("Get feedbacks by user error:", error);
      return res.status(400).json({
        status: false,
        message: error.message || "Failed to get feedbacks",
      });
    }
  },

  async delete(req: Request, res: Response) {
    try {
      const userId = req.user?._id;
      const { id } = req.params;

      if (!userId) {
        return res.status(401).json({
          status: false,
          message: "Unauthorized",
        });
      }

      if (!id) {
        return res.status(400).json({
          status: false,
          message: "Feedback ID is required",
        });
      }

      await FeedbackService.deleteFeedback(id, String(userId));

      return res.status(200).json({
        status: true,
        message: "Feedback deleted successfully",
      });
    } catch (error: any) {
      console.error("Delete feedback error:", error);
      return res.status(400).json({
        status: false,
        message: error.message || "Failed to delete feedback",
      });
    }
  },
};
