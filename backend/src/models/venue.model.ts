import { Schema, model, Document } from "mongoose";

export interface IVenue extends Document {
  country: string;
  province: string;
  district: string;
  ward: string;
  street: string;
  mapUrl?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const VenueSchema = new Schema<IVenue>(
  {
    country: { type: String, required: true, trim: true },
    province: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    ward: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    mapUrl: { type: String },
    coordinates: {
      lat: { type: Number },
      lng: { type: Number },
    },
  },
  { timestamps: true }
);

export const Venue = model<IVenue>("Venue", VenueSchema);
