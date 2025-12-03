import { AdminWallet } from "../models/admin-wallet.model";
import { EventRevenue } from "../models/event-revenue.model";
import { Transaction } from "../models/transaction.model";
import { Wallet } from "../models/wallet.model";
import { Event } from "../models/event.model";
import mongoose from "mongoose";

const PLATFORM_FEE_PERCENTAGE = 0.20; // 20% phí nền tảng
const ORGANIZER_SHARE_PERCENTAGE = 1 - PLATFORM_FEE_PERCENTAGE; // 80% cho organizer

export const EventRevenueService = {
    /**
     * Tạo hoặc cập nhật revenue record cho event
     * Được gọi khi có order PAID mới
     */
    async recordTicketSale(
        eventId: mongoose.Types.ObjectId,
        organizerId: mongoose.Types.ObjectId,
        amount: number,
        quantity: number,
        eventEndTime: Date
    ) {
        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            // Tìm hoặc tạo revenue record
            let eventRevenue = await EventRevenue.findOne({ eventId }).session(session);

            if (!eventRevenue) {
                // Tạo mới
                const created = await EventRevenue.create(
                    [
                        {
                            eventId,
                            organizerId,
                            totalRevenue: amount,
                            platformFee: amount * PLATFORM_FEE_PERCENTAGE,
                            organizerShare: amount * ORGANIZER_SHARE_PERCENTAGE,
                            totalTicketsSold: quantity,
                            currency: "VND",
                            isSettled: false,
                            eventEndTime,
                        },
                    ],
                    { session }
                );
                eventRevenue = created[0];
            } else {
                // Cập nhật
                eventRevenue.totalRevenue += amount;
                eventRevenue.platformFee = eventRevenue.totalRevenue * PLATFORM_FEE_PERCENTAGE;
                eventRevenue.organizerShare = eventRevenue.totalRevenue * ORGANIZER_SHARE_PERCENTAGE;
                eventRevenue.totalTicketsSold += quantity;
                await eventRevenue.save({ session });
            }

            // Thêm tiền vào admin wallet
            const adminWallet = await (AdminWallet as any).getOrCreateAdminWallet();
            adminWallet.balance += amount;
            adminWallet.totalRevenue += amount;
            adminWallet.lastTransactionAt = new Date();
            await adminWallet.save({ session });

            await session.commitTransaction();

            return {
                success: true,
                eventRevenue,
                adminWallet,
            };
        } catch (error: any) {
            await session.abortTransaction();
            throw new Error(`Failed to record ticket sale: ${error.message}`);
        } finally {
            session.endSession();
        }
    },

    /**
     * Phân chia doanh thu khi sự kiện kết thúc
     * 80% cho organizer, 20% giữ lại cho admin
     */
    async settleEventRevenue(eventId: mongoose.Types.ObjectId) {
        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            const eventRevenue = await EventRevenue.findOne({ eventId }).session(session);

            if (!eventRevenue) {
                throw new Error("Event revenue record not found");
            }

            if (eventRevenue.isSettled) {
                throw new Error("Event revenue already settled");
            }

            // Kiểm tra sự kiện đã kết thúc chưa
            const now = new Date();
            if (eventRevenue.eventEndTime > now) {
                throw new Error("Event has not ended yet");
            }

            // Lấy admin wallet
            const adminWallet = await (AdminWallet as any).getOrCreateAdminWallet();

            // Kiểm tra số dư admin wallet
            if (adminWallet.balance < eventRevenue.organizerShare) {
                throw new Error("Insufficient balance in admin wallet");
            }

            // Lấy hoặc tạo ví của organizer
            let organizerWallet = await Wallet.findOne({ userId: eventRevenue.organizerId }).session(session);

            if (!organizerWallet) {
                // Tạo ví mới cho organizer nếu chưa có
                const created = await Wallet.create(
                    [
                        {
                            userId: eventRevenue.organizerId,
                            balance: 0,
                            currency: "VND",
                        },
                    ],
                    { session }
                );
                organizerWallet = created[0];
            }

            if (!organizerWallet) {
                throw new Error("Failed to create or find organizer wallet");
            }

            // Chuyển 80% cho organizer
            adminWallet.balance -= eventRevenue.organizerShare;
            adminWallet.totalWithdrawn += eventRevenue.organizerShare;
            adminWallet.lastTransactionAt = new Date();
            await adminWallet.save({ session });

            organizerWallet.balance += eventRevenue.organizerShare;
            await organizerWallet.save({ session });

            // Lấy thông tin event
            const event = await Event.findById(eventId).select("name").session(session);

            // Tạo transaction log
            const transaction = await Transaction.create(
                [
                    {
                        fromWallet: adminWallet._id,
                        toWallet: organizerWallet._id,
                        type: "transfer",
                        amount: eventRevenue.organizerShare,
                        currency: "VND",
                        description: `Phân chia doanh thu sự kiện: ${event?.name || eventId} (80% cho organizer)`,
                        eventId,
                        status: "completed",
                        completedAt: new Date(),
                        metadata: {
                            action: "event_revenue_settlement",
                            totalRevenue: eventRevenue.totalRevenue,
                            platformFee: eventRevenue.platformFee,
                            organizerShare: eventRevenue.organizerShare,
                            platformFeePercentage: PLATFORM_FEE_PERCENTAGE * 100,
                            organizerSharePercentage: ORGANIZER_SHARE_PERCENTAGE * 100,
                        },
                    },
                ],
                { session }
            );

            // Cập nhật revenue record
            eventRevenue.isSettled = true;
            eventRevenue.settledAt = new Date();
            eventRevenue.settledTransactionId = transaction[0]._id;
            await eventRevenue.save({ session });

            await session.commitTransaction();

            return {
                success: true,
                eventRevenue,
                transaction: transaction[0],
                organizerWallet,
                adminWallet,
            };
        } catch (error: any) {
            await session.abortTransaction();
            throw error;
        } finally {
            session.endSession();
        }
    },

    /**
     * Lấy danh sách sự kiện cần settle (đã kết thúc nhưng chưa phân chia)
     */
    async getPendingSettlements() {
        const now = new Date();

        const pendingEvents = await EventRevenue.find({
            isSettled: false,
            eventEndTime: { $lt: now }, // Đã kết thúc
        })
            .populate("eventId", "name startTime endTime")
            .populate("organizerId", "name email")
            .sort({ eventEndTime: 1 });

        return pendingEvents;
    },

    /**
     * Tự động settle tất cả các sự kiện đã kết thúc
     */
    async autoSettleCompletedEvents() {
        const pendingEvents = await this.getPendingSettlements();

        const results = {
            total: pendingEvents.length,
            success: 0,
            failed: 0,
            errors: [] as any[],
        };

        for (const eventRevenue of pendingEvents) {
            try {
                await this.settleEventRevenue(eventRevenue.eventId);
                results.success++;
            } catch (error: any) {
                results.failed++;
                results.errors.push({
                    eventId: eventRevenue.eventId,
                    error: error.message,
                });
            }
        }

        return results;
    },

    /**
     * Lấy thống kê revenue theo event
     */
    async getEventRevenueStats(eventId: mongoose.Types.ObjectId) {
        const eventRevenue = await EventRevenue.findOne({ eventId })
            .populate("eventId", "name startTime endTime")
            .populate("organizerId", "name email");

        if (!eventRevenue) {
            return null;
        }

        return {
            eventId: eventRevenue.eventId,
            organizerId: eventRevenue.organizerId,
            totalRevenue: eventRevenue.totalRevenue,
            platformFee: eventRevenue.platformFee,
            organizerShare: eventRevenue.organizerShare,
            totalTicketsSold: eventRevenue.totalTicketsSold,
            currency: eventRevenue.currency,
            isSettled: eventRevenue.isSettled,
            settledAt: eventRevenue.settledAt,
            eventEndTime: eventRevenue.eventEndTime,
            platformFeePercentage: PLATFORM_FEE_PERCENTAGE * 100,
            organizerSharePercentage: ORGANIZER_SHARE_PERCENTAGE * 100,
        };
    },

    /**
     * Lấy tổng quan revenue của admin
     */
    async getAdminRevenueOverview() {
        const [totalStats, settledStats, pendingStats] = await Promise.all([
            EventRevenue.aggregate([
                {
                    $group: {
                        _id: null,
                        totalRevenue: { $sum: "$totalRevenue" },
                        totalPlatformFee: { $sum: "$platformFee" },
                        totalOrganizerShare: { $sum: "$organizerShare" },
                        totalTicketsSold: { $sum: "$totalTicketsSold" },
                        totalEvents: { $sum: 1 },
                    },
                },
            ]),
            EventRevenue.aggregate([
                { $match: { isSettled: true } },
                {
                    $group: {
                        _id: null,
                        settledRevenue: { $sum: "$totalRevenue" },
                        settledPlatformFee: { $sum: "$platformFee" },
                        settledOrganizerShare: { $sum: "$organizerShare" },
                        settledEvents: { $sum: 1 },
                    },
                },
            ]),
            EventRevenue.aggregate([
                { $match: { isSettled: false } },
                {
                    $group: {
                        _id: null,
                        pendingRevenue: { $sum: "$totalRevenue" },
                        pendingPlatformFee: { $sum: "$platformFee" },
                        pendingOrganizerShare: { $sum: "$organizerShare" },
                        pendingEvents: { $sum: 1 },
                    },
                },
            ]),
        ]);

        const adminWallet = await (AdminWallet as any).getOrCreateAdminWallet();

        return {
            adminWallet: {
                balance: adminWallet.balance,
                totalRevenue: adminWallet.totalRevenue,
                totalWithdrawn: adminWallet.totalWithdrawn,
            },
            total: totalStats[0] || {
                totalRevenue: 0,
                totalPlatformFee: 0,
                totalOrganizerShare: 0,
                totalTicketsSold: 0,
                totalEvents: 0,
            },
            settled: settledStats[0] || {
                settledRevenue: 0,
                settledPlatformFee: 0,
                settledOrganizerShare: 0,
                settledEvents: 0,
            },
            pending: pendingStats[0] || {
                pendingRevenue: 0,
                pendingPlatformFee: 0,
                pendingOrganizerShare: 0,
                pendingEvents: 0,
            },
            platformFeePercentage: PLATFORM_FEE_PERCENTAGE * 100,
            organizerSharePercentage: ORGANIZER_SHARE_PERCENTAGE * 100,
        };
    },
};
