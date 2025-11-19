import mongoose, { Schema, Document } from "mongoose";

export interface IWallet extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  balance: number; // Số dư ví (đơn vị: VND hoặc currency tương ứng)
  currency: string; // Loại tiền tệ (mặc định: "VND")
  createdAt: Date;
  updatedAt: Date;
}

const walletSchema = new Schema<IWallet>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, // Mỗi user chỉ có 1 ví
      index: true,
    },
    balance: {
      type: Number,
      required: true,
      default: 0,
      min: 0, // Số dư không được âm
    },
    currency: {
      type: String,
      required: true,
      default: "VND",
      enum: ["VND", "USD"], // Có thể mở rộng thêm các loại tiền tệ khác
    },
  },
  { timestamps: true }
);

export const Wallet = mongoose.model<IWallet>("Wallet", walletSchema);
