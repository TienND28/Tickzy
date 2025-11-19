//thêm model này để chống double-run (idempotency) khi payOS gửi webhook nhiều lần

import { Schema, model } from "mongoose";

const PaymentLogSchema = new Schema(
    {
        orderCode: { type: String, unique: true, required: true }, // từ payOS
        kind: { type: String, enum: ["LISTING", "ORDER", "DEPOSIT"], required: true }, // Thêm DEPOSIT cho wallet nạp tiền
        refId: { type: String, required: true }, // eventId, orderId, hoặc userId (cho DEPOSIT)
        amount: { type: Number, required: true },
        status: { type: String, required: true }, // ví dụ: "PAID"
        raw: { type: Schema.Types.Mixed },         // lưu payload để audit
    },
    { timestamps: true }
);

export const PaymentLog = model("PaymentLog", PaymentLogSchema);
