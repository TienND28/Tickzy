
import { Event, type IEvent } from "../models/event.model";
import { EventApproval } from "../models/eventApproval.model";

export const EventService = {
  async createWithApproval(data: Partial<IEvent>, organizerId: any) {
    const event = new Event({ ...data, isPublished: false });
    await event.save();
    const approval = await EventApproval.create({
      eventId: event._id,
      organizerId: organizerId,
      status: "pending"
    });
    return { event, approval };
  },
  async getAll() {
    return Event.find({ isPublished: true }).populate("venue eventType organizer");
  },

  async getById(id: string) {
    return Event.findById(id).populate("venue eventType organizer");
  },

  async create(data: Partial<IEvent>) {
    // Logic validation tại service
    if (!data.venue && !data.customVenue) {
      throw new Error("Either venue or customVenue must be provided");
    }

    if (data.startTime && data.endTime) {
      if (new Date(data.endTime) <= new Date(data.startTime)) {
        throw new Error("endTime must be after startTime");
      }
    }

    const event = new Event(data);
    return event.save();
  },

  async update(id: string, data: Partial<IEvent>) {
    if (data.startTime && data.endTime) {
      if (new Date(data.endTime) <= new Date(data.startTime)) {
        throw new Error("endTime must be after startTime");
      }
    }

    if ((data.venue !== undefined || data.customVenue !== undefined) && 
        !data.venue && !data.customVenue) {
      throw new Error("Either venue or customVenue must be provided");
    }

    return Event.findByIdAndUpdate(id, data, { new: true }).populate("venue eventType organizer");
  },

  async remove(id: string) {
    return Event.findByIdAndDelete(id);
  },

  async searchByName(keyword: string) {
    const q = (keyword || "").trim();
    if (!q) return [];

    // Escape regex special chars to avoid unintended matches / regex injection
    const escaped = q.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&");

    // Only search among published events
    return Event.find({ isPublished: true, name: { $regex: escaped, $options: "i" } }).populate(
      "venue eventType organizer"
    );
  },
};
