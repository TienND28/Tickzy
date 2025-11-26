import { Schema, model, Document } from "mongoose";

export interface IOrder extends Document {
  _id: any;
  userId: Schema.Types.ObjectId;
  eventId: Schema.Types.ObjectId;
  quantity: number;
  totalAmount: number;
  status: "PENDING" | "PAID" | "FAILED" | "CANCELLED";
  paymentMethod: string; // "PAYOS", "WALLET", etc.
  paymentOrderCode?: string; // từ PayOS
  transactionId?: Schema.Types.ObjectId; // Transaction reference từ wallet
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const OrderSchema = new Schema<IOrder>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["PENDING", "PAID", "FAILED", "CANCELLED"],
      default: "PENDING",
    },
    paymentMethod: {
      type: String,
      default: "PAYOS",
    },
    paymentOrderCode: {
      type: String,
      sparse: true, // cho phép null/undefined nhưng phải unique khi có giá trị
    },

    transactionId: {
      type: Schema.Types.ObjectId,
      ref: "Transaction",
      required: false,
    },
    buyerName: {
      type: String,
      required: true,
    },
    buyerEmail: {
      type: String,
      required: true,
    },
    buyerPhone: {
      type: String,
      required: true,
    },
    notes: String,
  },
  { timestamps: true }
);

export const Order = model<IOrder>("Order", OrderSchema);
