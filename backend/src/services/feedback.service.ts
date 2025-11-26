import { FeedbackModel } from "../models/feedback.model";
import { Types } from "mongoose";

export const FeedbackService = {
  async createFeedback(data: {
    userId: string;
    eventId: string;
    comment: string;
    tags?: string[];
    images?: string[];
  }) {
    // Validate ObjectId format
    if (!Types.ObjectId.isValid(data.userId)) {
      throw new Error("Invalid user ID");
    }
    if (!Types.ObjectId.isValid(data.eventId)) {
      throw new Error("Invalid event ID");
    }

    // Check if user already submitted feedback for this event
    const existingFeedback = await FeedbackModel.findOne({
      userId: new Types.ObjectId(data.userId),
      eventId: new Types.ObjectId(data.eventId),
    });

    if (existingFeedback) {
      throw new Error("You have already submitted feedback for this event");
    }

    return await FeedbackModel.create({
      userId: new Types.ObjectId(data.userId),
      eventId: new Types.ObjectId(data.eventId),
      comment: data.comment,
      tags: data.tags || [],
      images: data.images || [],
    });
  },

  async getFeedbackByEvent(eventId: string) {
    if (!Types.ObjectId.isValid(eventId)) {
      throw new Error("Invalid event ID");
    }

    return await FeedbackModel.find({ eventId: new Types.ObjectId(eventId) })
      .populate("userId", "name email avatar")
      .sort({ createdAt: -1 });
  },

  async getFeedbackByUser(userId: string) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new Error("Invalid user ID");
    }

    return await FeedbackModel.find({ userId: new Types.ObjectId(userId) })
      .populate("eventId", "name coverImage startTime endTime")
      .sort({ createdAt: -1 });
  },

  async deleteFeedback(feedbackId: string, userId: string) {
    if (!Types.ObjectId.isValid(feedbackId)) {
      throw new Error("Invalid feedback ID");
    }
    if (!Types.ObjectId.isValid(userId)) {
      throw new Error("Invalid user ID");
    }

    const feedback = await FeedbackModel.findOne({
      _id: new Types.ObjectId(feedbackId),
      userId: new Types.ObjectId(userId),
    });

    if (!feedback) {
      throw new Error("Feedback not found or unauthorized");
    }

    await feedback.deleteOne();
    return true;
  },
};
