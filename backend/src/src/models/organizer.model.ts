import { Schema, model, Document } from "mongoose";

export interface IOrganizer extends Document {
  name: string;
  logo: string; // 275x275
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

const OrganizerSchema = new Schema<IOrganizer>(
  {
    name: { type: String, required: true, trim: true },
    logo: { type: String, required: true },
    description: { type: String, trim: true },
  },
  { timestamps: true }
);

export const Organizer = model<IOrganizer>("Organizer", OrganizerSchema);
