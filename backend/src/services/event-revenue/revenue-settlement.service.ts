import { EventRevenue } from "../../models/event-revenue.model";
import { AdminWallet } from "../../models/admin-wallet.model";
import { Wallet } from "../../models/wallet.model";
import { Transaction } from "../../models/transaction.model";
import { Event } from "../../models/event.model";
import mongoose from "mongoose";

const PLATFORM_FEE_PERCENTAGE = 0.20; // 20% phí nền tảng
const ORGANIZER_SHARE_PERCENTAGE = 1 - PLATFORM_FEE_PERCENTAGE; // 80% cho organizer

/**
 * Service xử lý phân chia doanh thu khi sự kiện kết thúc
 */
export const RevenueSettlementService = {
    /**
     * Phân chia doanh thu cho một sự kiện cụ thể
     * 80% cho organizer, 20% giữ lại cho admin
     */
    async settleEventRevenue(eventId: mongoose.Types.ObjectId) {
        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            const eventRevenue = await EventRevenue.findOne({ eventId }).session(session);

            //1. Kiểm tra sự kiện có tồn tại hay không
            if (!eventRevenue) {
                throw new Error("Event revenue record not found");
            }

            //2. Kiểm tra sự kiện đã được thanh toán chưa
            if (eventRevenue.isSettled) {
                throw new Error("Event revenue already settled");
            }

            //3. Kiểm tra sự kiện đã kết thúc chưa
            const now = new Date();
            if (eventRevenue.eventEndTime > now) {
                throw new Error("Event has not ended yet");
            }

            //4. Lấy admin wallet
            const adminWallet = await (AdminWallet as any).getOrCreateAdminWallet();

            //5.     Kiểm tra số dư admin wallet
            if (adminWallet.balance < eventRevenue.organizerShare) {
                throw new Error("Insufficient balance in admin wallet");
            }

            //6. Lấy hoặc tạo ví của organizer
            let organizerWallet = await Wallet.findOne({ userId: eventRevenue.organizerId }).session(session);

            //7. Kiểm tra organizer wallet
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

            //8. Kiểm tra organizer wallet
            if (!organizerWallet) {
                throw new Error("Failed to create or find organizer wallet");
            }

            //9. Chuyển 80% cho organizer
            adminWallet.balance -= eventRevenue.organizerShare;
            adminWallet.totalWithdrawn += eventRevenue.organizerShare;
            adminWallet.lastTransactionAt = new Date();
            await adminWallet.save({ session });

            organizerWallet.balance += eventRevenue.organizerShare;
            await organizerWallet.save({ session });

            //10. Lấy thông tin event
            const event = await Event.findById(eventId).select("name").session(session);

            //11. Tạo transaction log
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

            //12. Cập nhật revenue record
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
     * Kiểm tra xem event đã được settle chưa
     */
    async isEventSettled(eventId: mongoose.Types.ObjectId): Promise<boolean> {
        const eventRevenue = await EventRevenue.findOne({ eventId });
        return eventRevenue?.isSettled || false;
    },
};
