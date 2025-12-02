import mongoose, { Schema, Document, Types } from "mongoose";

export interface IDistrict extends Document {
  code: number;
  name: string;
  provinceId: Types.ObjectId;
  deleted?: boolean;
}

const districtSchema = new Schema<IDistrict>(
  {
    code: { type: Number, required: true },
    name: { type: String, required: true, trim: true },
    provinceId: {
      type: Schema.Types.ObjectId,
      ref: "Province",
      required: true,
    },
    deleted: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

districtSchema.index({ provinceId: 1 });
districtSchema.index({ code: 1 });

export const District = mongoose.model<IDistrict>("District", districtSchema);
