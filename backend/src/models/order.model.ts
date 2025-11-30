import { Schema, model, Document } from "mongoose";

export interface IOrder extends Document {
  _id: any;
  userId: Schema.Types.ObjectId;
  eventId: Schema.Types.ObjectId;
  quantity: number;
  totalAmount: number;
  ticketTypeName: string; // Tên loại vé (ví dụ: "VÉ TIÊU CHUẨN", "VÉ VIP")
  ticketTypeIndex: number; // Chỉ số loại vé trong mảng ticketTypes của event
  ticketPrice: number; // Giá vé đơn vị
  status: "PENDING" | "PAID" | "FAILED" | "CANCELLED";
  paymentMethod: string; // "PAYOS", "WALLET", etc.
  paymentOrderCode?: string; // từ PayOS
  transactionId?: Schema.Types.ObjectId; // Transaction reference từ wallet
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  notes?: string;
  ticketCode?: string; // Mã vé duy nhất (ví dụ: TK-ORDERID-INDEX)
  isUsed: boolean; // Vé đã được sử dụng chưa
  usedAt?: Date; // Thời gian sử dụng vé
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
    ticketTypeName: {
      type: String,
      required: true,
    },
    ticketTypeIndex: {
      type: Number,
      required: true,
      min: 0,
    },
    ticketPrice: {
      type: Number,
      required: true,
      min: 0,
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
    ticketCode: {
      type: String,
      sparse: true, // cho phép null/undefined nhưng phải unique khi có giá trị
    },
    isUsed: {
      type: Boolean,
      default: false,
    },
    usedAt: {
      type: Date,
      required: false,
    },
  },
  { timestamps: true }
);

export const Order = model<IOrder>("Order", OrderSchema);
