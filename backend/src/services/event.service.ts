import { Event, type IEvent } from "../models/event.model";

export const EventService = {
  async getAll() {
    return Event.find().populate("venue eventType organizer");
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

    if (data.venue === undefined && data.customVenue === undefined) {
      throw new Error("Either venue or customVenue must be provided");
    }

    return Event.findByIdAndUpdate(id, data, { new: true }).populate("venue eventType organizer");
  },

  async remove(id: string) {
    return Event.findByIdAndDelete(id);
  },

  async searchByName(keyword: string) {
    return Event.find({ name: { $regex: keyword, $options: "i" } }).populate("venue eventType organizer");
  },
};
