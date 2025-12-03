import { EventRevenue } from "../../models/event-revenue.model";
import { AdminWallet } from "../../models/admin-wallet.model";
import mongoose from "mongoose";

const PLATFORM_FEE_PERCENTAGE = 0.20; // 20% phí nền tảng
const ORGANIZER_SHARE_PERCENTAGE = 1 - PLATFORM_FEE_PERCENTAGE;


export const RevenueTrackingService = {
    /**
     * Ghi nhận doanh thu khi có vé được bán
     * Tự động cộng tiền vào Admin Wallet và cập nhật EventRevenue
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
     * Lấy thông tin revenue của một event
     */
    async getEventRevenue(eventId: mongoose.Types.ObjectId) {
        return await EventRevenue.findOne({ eventId })
            .populate("eventId", "name startTime endTime")
            .populate("organizerId", "name email");
    },

    /**
     * Kiểm tra xem event đã có revenue record chưa
     */
    async hasRevenueRecord(eventId: mongoose.Types.ObjectId): Promise<boolean> {
        const count = await EventRevenue.countDocuments({ eventId });
        return count > 0;
    },
};
