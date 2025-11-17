import mongoose, { Schema, Document } from "mongoose";

export interface IProvince extends Document {
  code: number;
  name: string;     
  deleted?: boolean; 
}

const provinceSchema = new Schema<IProvince>(
  {
    code: {type: Number, required: true, unique: true},
    name: { type: String, required: true, trim: true },
    deleted: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const Province = mongoose.model<IProvince>("Province", provinceSchema);
