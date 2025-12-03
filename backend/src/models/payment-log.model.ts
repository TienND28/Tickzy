//thêm model này để chống double-run (idempotency) khi payOS gửi webhook nhiều lần

import { Schema, model } from "mongoose";

const PaymentLogSchema = new Schema(
    {
        orderCode: { type: String, unique: true, required: true }, // từ payOS
        kind: { type: String, enum: ["LISTING", "ORDER"], required: true },
        refId: { type: String, required: true }, // eventId hoặc orderId
        amount: { type: Number, required: true },
        status: { type: String, required: true }, // ví dụ: "PAID"
        raw: { type: Schema.Types.Mixed },         // lưu payload để audit
    },
    { timestamps: true }
);

export const PaymentLog = model("PaymentLog", PaymentLogSchema);
