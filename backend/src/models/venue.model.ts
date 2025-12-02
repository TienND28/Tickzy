import { Schema, model, Document, Types } from "mongoose";

export interface IVenue extends Document {
  name: string;
  province: Types.ObjectId;
  district: Types.ObjectId;
  ward: Types.ObjectId;
  street: string;
  mapUrl?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  deleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const VenueSchema = new Schema<IVenue>(
  {
    name: { type: String, required: true, trim: true },

    province: { type: Schema.Types.ObjectId, ref: "Province", required: true },
    district: { type: Schema.Types.ObjectId, ref: "District", required: true },
    ward: { type: Schema.Types.ObjectId, ref: "Ward", required: true },

    street: { type: String, required: true, trim: true },

    mapUrl: { type: String, trim: true },

    coordinates: {
      lat: { type: Number },
      lng: { type: Number },
    },

    deleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

VenueSchema.index({ deleted: 1 });

export const Venue = model<IVenue>("Venue", VenueSchema);
