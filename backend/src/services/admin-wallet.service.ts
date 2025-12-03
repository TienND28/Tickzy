import { AdminWallet } from "../models/admin-wallet.model";
import { Transaction } from "../models/transaction.model";
import mongoose from "mongoose";

export const AdminWalletService = {
    /**
     * Lấy hoặc tạo admin wallet (singleton)
     */
    async getOrCreateAdminWallet() {
        return (AdminWallet as any).getOrCreateAdminWallet();
    },

    /**
     * Lấy thông tin admin wallet
     */
    async getAdminWalletInfo() {
        const wallet = await this.getOrCreateAdminWallet();
        return {
            _id: wallet._id,
            balance: wallet.balance,
            totalRevenue: wallet.totalRevenue,
            totalWithdrawn: wallet.totalWithdrawn,
            currency: wallet.currency,
            isActive: wallet.isActive,
            lastTransactionAt: wallet.lastTransactionAt,
            createdAt: wallet.createdAt,
            updatedAt: wallet.updatedAt,
        };
    },

    /**
     * Thêm tiền vào admin wallet (từ ticket purchase)
     * @param amount - Số tiền
     * @param orderId - ID đơn hàng
     * @param eventId - ID sự kiện
     * @param description - Mô tả giao dịch
     */
    async addRevenue(
        amount: number,
        orderId: mongoose.Types.ObjectId,
        eventId: mongoose.Types.ObjectId,
        description: string
    ) {
        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            const adminWallet = await this.getOrCreateAdminWallet();

            // Cập nhật số dư và tổng doanh thu
            adminWallet.balance += amount;
            adminWallet.totalRevenue += amount;
            adminWallet.lastTransactionAt = new Date();
            await adminWallet.save({ session });

            // Tạo transaction log
            const transaction = await Transaction.create(
                [
                    {
                        toWallet: adminWallet._id,
                        type: "purchase",
                        amount,
                        currency: adminWallet.currency,
                        description,
                        orderId,
                        eventId,
                        status: "completed",
                        completedAt: new Date(),
                        metadata: {
                            walletType: "admin",
                            action: "revenue_from_ticket_purchase",
                        },
                    },
                ],
                { session }
            );

            await session.commitTransaction();

            return {
                success: true,
                wallet: adminWallet,
                transaction: transaction[0],
            };
        } catch (error: any) {
            await session.abortTransaction();
            throw new Error(`Failed to add revenue to admin wallet: ${error.message}`);
        } finally {
            session.endSession();
        }
    },

    /**
     * Rút tiền từ admin wallet (withdrawal)
     * @param amount - Số tiền rút
     * @param description - Mô tả
     * @param metadata - Thông tin thêm
     */
    async withdrawFunds(
        amount: number,
        description: string,
        metadata?: any
    ) {
        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            const adminWallet = await this.getOrCreateAdminWallet();

            // Kiểm tra số dư
            if (adminWallet.balance < amount) {
                throw new Error("Insufficient balance in admin wallet");
            }

            // Cập nhật số dư
            adminWallet.balance -= amount;
            adminWallet.totalWithdrawn += amount;
            adminWallet.lastTransactionAt = new Date();
            await adminWallet.save({ session });

            // Tạo transaction log
            const transaction = await Transaction.create(
                [
                    {
                        fromWallet: adminWallet._id,
                        type: "withdrawal",
                        amount,
                        currency: adminWallet.currency,
                        description,
                        status: "completed",
                        completedAt: new Date(),
                        metadata: {
                            walletType: "admin",
                            action: "withdrawal",
                            ...metadata,
                        },
                    },
                ],
                { session }
            );

            await session.commitTransaction();

            return {
                success: true,
                wallet: adminWallet,
                transaction: transaction[0],
            };
        } catch (error: any) {
            await session.abortTransaction();
            throw error;
        } finally {
            session.endSession();
        }
    },

    /**
     * Lấy lịch sử giao dịch của admin wallet
     * @param page - Trang
     * @param limit - Số lượng mỗi trang
     * @param type - Loại giao dịch (purchase, withdrawal, etc.)
     */
    async getTransactionHistory(
        page: number = 1,
        limit: number = 20,
        type?: string
    ) {
        const adminWallet = await this.getOrCreateAdminWallet();

        const filter: any = {
            $or: [
                { fromWallet: adminWallet._id },
                { toWallet: adminWallet._id },
            ],
        };

        if (type) {
            filter.type = type;
        }

        const skip = (page - 1) * limit;

        const [transactions, total] = await Promise.all([
            Transaction.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .populate("orderId")
                .populate("eventId", "name coverImage startTime")
                .lean(),
            Transaction.countDocuments(filter),
        ]);

        return {
            transactions,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        };
    },

    /**
     * Lấy thống kê admin wallet
     * @param startDate - Ngày bắt đầu
     * @param endDate - Ngày kết thúc
     */
    async getStatistics(startDate?: Date, endDate?: Date) {
        const adminWallet = await this.getOrCreateAdminWallet();

        const matchFilter: any = {
            toWallet: adminWallet._id,
            status: "completed",
        };

        if (startDate || endDate) {
            matchFilter.createdAt = {};
            if (startDate) matchFilter.createdAt.$gte = startDate;
            if (endDate) matchFilter.createdAt.$lte = endDate;
        }

        const stats = await Transaction.aggregate([
            { $match: matchFilter },
            {
                $group: {
                    _id: "$type",
                    totalAmount: { $sum: "$amount" },
                    count: { $sum: 1 },
                },
            },
        ]);

        return {
            wallet: {
                balance: adminWallet.balance,
                totalRevenue: adminWallet.totalRevenue,
                totalWithdrawn: adminWallet.totalWithdrawn,
            },
            statistics: stats,
            period: {
                startDate,
                endDate,
            },
        };
    },
};
