import mongoose, { Schema, Document } from "mongoose";

/**
 * Event Revenue - Theo dõi doanh thu từng sự kiện
 * Mỗi sự kiện có 1 bản ghi revenue để tracking
 */
export interface IEventRevenue extends Document {
    _id: mongoose.Types.ObjectId;
    eventId: mongoose.Types.ObjectId;
    organizerId: mongoose.Types.ObjectId;
    totalRevenue: number; // Tổng doanh thu từ bán vé
    platformFee: number; // Phí nền tảng (20%)
    organizerShare: number; // Phần của organizer (80%)
    totalTicketsSold: number; // Tổng số vé đã bán
    currency: string;

    // Trạng thái phân chia
    isSettled: boolean; // Đã phân chia chưa
    settledAt?: Date; // Thời gian phân chia
    settledTransactionId?: mongoose.Types.ObjectId; // Transaction ID khi phân chia

    // Metadata
    eventEndTime: Date; // Lưu lại thời gian kết thúc sự kiện
    createdAt: Date;
    updatedAt: Date;
}

const eventRevenueSchema = new Schema<IEventRevenue>(
    {
        eventId: {
            type: Schema.Types.ObjectId,
            ref: "Event",
            required: true,
            unique: true, // Mỗi event chỉ có 1 revenue record
            index: true,
        },
        organizerId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        totalRevenue: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
        },
        platformFee: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
        },
        organizerShare: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
        },
        totalTicketsSold: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
        },
        currency: {
            type: String,
            required: true,
            default: "VND",
            enum: ["VND", "USD"],
        },
        isSettled: {
            type: Boolean,
            required: true,
            default: false,
            index: true,
        },
        settledAt: {
            type: Date,
            required: false,
        },
        settledTransactionId: {
            type: Schema.Types.ObjectId,
            ref: "Transaction",
            required: false,
        },
        eventEndTime: {
            type: Date,
            required: true,
            index: true,
        },
    },
    {
        timestamps: true,
        collection: "event_revenues"
    }
);

// Index để tìm các sự kiện cần settle
eventRevenueSchema.index({ isSettled: 1, eventEndTime: 1 });

export const EventRevenue = mongoose.model<IEventRevenue>("EventRevenue", eventRevenueSchema);
