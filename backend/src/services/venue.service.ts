import { Venue, type IVenue } from "../models/venue.model";

export const VenueService = {
  async getAll() {
    return Venue.find();
  },

  async getById(id: string) {
    return Venue.findById(id);
  },

  async create(data: Partial<IVenue>) {
    const venue = new Venue(data);
    return venue.save();
  },

  async update(id: string, data: Partial<IVenue>) {
    return Venue.findByIdAndUpdate(id, data, { new: true });
  },

  async remove(id: string) {
    return Venue.findByIdAndDelete(id);
  },
};
