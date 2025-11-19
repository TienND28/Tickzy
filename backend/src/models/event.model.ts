import { Schema, model, Document, Types } from "mongoose";

export interface IEvent extends Document {
  name: string;
  description?: string;
  venue: Types.ObjectId | string;
  customVenue?: {
    country: string;
    province: string;
    district: string;
    ward: string;
    street: string;
    mapUrl?: string;
    coordinates?: { lat: number; lng: number };
  };
  eventType: Types.ObjectId | string;
  eventImage?: string; // optional 720x958
  coverImage: string; // 1280x720
  organizer: {
    name: string;
    logo: string;
    description?: string;
  };
  organizerId: Types.ObjectId; // NEW: reference to User (organizer)
  startTime: Date;
  endTime: Date;
  saleStartTime?: Date;
  saleEndTime?: Date;
  ticketTypes: Array<{
    name: string;
    price: number;
    quantity: number;
  }>;
  createdAt: Date;
  updatedAt: Date;
  isPublished?: boolean;
}

const EventSchema = new Schema<IEvent>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    venue: { type: Schema.Types.ObjectId, ref: "Venue" },
    customVenue: {
      country: { type: String, trim: true },
      province: { type: String, trim: true },
      district: { type: String, trim: true },
      ward: { type: String, trim: true },
      street: { type: String, trim: true },
      mapUrl: { type: String },
      coordinates: {
        lat: { type: Number },
        lng: { type: Number },
      },
    },
    eventType: {
      type: Schema.Types.ObjectId,
      ref: "EventType",
      required: true,
    },
    eventImage: { type: String },
    coverImage: { type: String, required: true },
    organizer: {
      name: { type: String, required: true },
      logo: { type: String, required: true },
      description: String,
    },
  organizerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  saleStartTime: { type: Date },
  saleEndTime: { type: Date },
  ticketTypes: [
      {
        name: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true },
      },
    ],
  // Whether the event is visible to the public. Events created by organizers
  // and pending admin approval should remain unpublished (false) until
  // an admin approves them.
  isPublished: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

// Index để tìm kiếm theo tên sự kiện
EventSchema.index({ name: 1 });

export const Event = model<IEvent>("Event", EventSchema);
