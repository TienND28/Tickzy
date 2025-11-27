import { FeedbackModel } from "../models/feedback.model";
import { Order } from "../models/order.model";
import { Event } from "../models/event.model";
import { Types } from "mongoose";

export const FeedbackService = {
  async getEventsForFeedback(userId: string) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new Error("Invalid user ID");
    }

    const now = new Date();
    const userIdObj = new Types.ObjectId(userId);

    // Get all events where user has PAID orders (user đã tham gia)
    const paidOrders = await Order.find({
      userId: userIdObj,
      status: "PAID",
    }).select("eventId");

    const eventIds = paidOrders.map((order) => order.eventId);

    if (eventIds.length === 0) {
      return [];
    }

    // Get events that have ended (event đã kết thúc)
    const endedEvents = await Event.find({
      _id: { $in: eventIds },
      endTime: { $exists: true, $lt: now },
      isPublished: true,
    })
      .select("name coverImage startTime endTime eventType venue organizer")
      .populate("eventType", "name")
      .populate("venue", "name address")
      .sort({ endTime: -1 });

    return endedEvents;
  },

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

    // Check if event exists and has ended
    const event = await Event.findById(new Types.ObjectId(data.eventId));
    if (!event) {
      throw new Error("Event not found");
    }

    if (!event.endTime) {
      throw new Error("Event end time is not set");
    }

    const now = new Date();
    if (event.endTime > now) {
      throw new Error("You can only submit feedback after the event has ended");
    }

    // Check if user has purchased a ticket (Order with status = "PAID")
    const paidOrder = await Order.findOne({
      userId: new Types.ObjectId(data.userId),
      eventId: new Types.ObjectId(data.eventId),
      status: "PAID",
    });

    if (!paidOrder) {
      throw new Error("You must purchase a ticket to submit feedback for this event");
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
