import mongoose, { Schema, Document } from "mongoose";

/**
 * Admin Wallet - Ví tổng của hệ thống
 * Chỉ có DUY NHẤT 1 ví admin trong toàn bộ hệ thống
 * Tất cả tiền từ việc mua vé sẽ được chuyển vào đây
 */
export interface IAdminWallet extends Document {
    _id: mongoose.Types.ObjectId;
    walletType: "admin"; // Luôn là "admin"
    balance: number; // Số dư hiện tại
    totalRevenue: number; // Tổng doanh thu từ trước đến nay
    totalWithdrawn: number; // Tổng số tiền đã rút
    currency: string;
    isActive: boolean; // Trạng thái hoạt động
    lastTransactionAt?: Date; // Giao dịch cuối cùng
    createdAt: Date;
    updatedAt: Date;
}

const adminWalletSchema = new Schema<IAdminWallet>(
    {
        walletType: {
            type: String,
            required: true,
            default: "admin",
            enum: ["admin"],
            immutable: true, // Không thể thay đổi
        },
        balance: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
        },
        totalRevenue: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
        },
        totalWithdrawn: {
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
        isActive: {
            type: Boolean,
            required: true,
            default: true,
        },
        lastTransactionAt: {
            type: Date,
            required: false,
        },
    },
    {
        timestamps: true,
        collection: "admin_wallet" // Tên collection riêng
    }
);

// Index để đảm bảo chỉ có 1 admin wallet
adminWalletSchema.index({ walletType: 1 }, { unique: true });

// Static method để lấy hoặc tạo admin wallet (singleton pattern)
adminWalletSchema.statics.getOrCreateAdminWallet = async function () {
    let adminWallet = await this.findOne({ walletType: "admin" });

    if (!adminWallet) {
        adminWallet = await this.create({
            walletType: "admin",
            balance: 0,
            totalRevenue: 0,
            totalWithdrawn: 0,
            currency: "VND",
            isActive: true,
        });
    }

    return adminWallet;
};

export const AdminWallet = mongoose.model<IAdminWallet>("AdminWallet", adminWalletSchema);
