import mongoose, { Schema, Document, Types } from "mongoose";

export interface IWard extends Document {
  code: number;
  name: string;
  districtId: Types.ObjectId;
  deleted?: boolean;
}

const wardSchema = new Schema<IWard>(
  {
    code: { type: Number, required: true },
    name: { type: String, required: true, trim: true },
    districtId: {
      type: Schema.Types.ObjectId,
      ref: "District",
      required: true,
    },
    deleted: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

wardSchema.index({ districtId: 1 });
wardSchema.index({ code: 1 });

export const Ward = mongoose.model<IWard>("Ward", wardSchema);
