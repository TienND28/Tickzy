import { Schema, model, Document, Types } from "mongoose";

export interface IEvent extends Document {
  name?: string;
  description?: string;
  venue?: Types.ObjectId | string;
  customVenue?: {
    country: string;
    province: string;
    district: string;
    ward: string;
    street: string;
    mapUrl?: string;
    coordinates?: { lat: number; lng: number };
  };
  eventType?: Types.ObjectId | string;
  eventImage?: string; 
  coverImage?: string;
  nameOrganization?: string;
  logoOrganization?: string;
  descriptionOrganization?: string;
  draftTitle?: string;
  organizerId: Types.ObjectId;
  startTime?: Date;
  endTime?: Date;
  ticketSaleStartDate?: Date;
  ticketSaleEndDate?: Date;
  ticketTypes: Array<{
    name: string;
    price: number;
    quantity: number;
    description?: string;
    image?: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
  isPublished?: boolean;
}

const EventSchema = new Schema<IEvent>(
  {
    name: { type: String, trim: true },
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
    },
    eventImage: { type: String },
    coverImage: { type: String },
    nameOrganization: { type: String },
    logoOrganization: { type: String },
    descriptionOrganization: { type: String },
    draftTitle: { type: String, trim: true },
    organizerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    startTime: { type: Date },
    endTime: { type: Date },
    ticketSaleStartDate: { type: Date },
    ticketSaleEndDate: { type: Date },
    ticketTypes: {
      type: [
        {
          name: { type: String, required: true },
          price: { type: Number, required: true },
          quantity: { type: Number, required: true },
          description: { type: String },
          image: { type: String },
        },
      ],
      default: [],
    },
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
