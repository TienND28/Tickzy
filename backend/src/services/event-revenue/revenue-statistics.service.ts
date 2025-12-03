import { EventRevenue } from "../../models/event-revenue.model";
import { AdminWallet } from "../../models/admin-wallet.model";
import mongoose from "mongoose";

const PLATFORM_FEE_PERCENTAGE = 0.20; // 20% phí nền tảng
const ORGANIZER_SHARE_PERCENTAGE = 1 - PLATFORM_FEE_PERCENTAGE; // 80% cho organizer

/**
 * Service xử lý thống kê và báo cáo doanh thu
 */
export const RevenueStatisticsService = {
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

    /**
     * Lấy thống kê revenue theo organizer
     */
    async getOrganizerRevenueStats(organizerId: mongoose.Types.ObjectId) {
        const stats = await EventRevenue.aggregate([
            { $match: { organizerId } },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: "$totalRevenue" },
                    totalPlatformFee: { $sum: "$platformFee" },
                    totalOrganizerShare: { $sum: "$organizerShare" },
                    totalTicketsSold: { $sum: "$totalTicketsSold" },
                    totalEvents: { $sum: 1 },
                    settledEvents: {
                        $sum: { $cond: ["$isSettled", 1, 0] },
                    },
                    pendingEvents: {
                        $sum: { $cond: ["$isSettled", 0, 1] },
                    },
                },
            },
        ]);

        return stats[0] || {
            totalRevenue: 0,
            totalPlatformFee: 0,
            totalOrganizerShare: 0,
            totalTicketsSold: 0,
            totalEvents: 0,
            settledEvents: 0,
            pendingEvents: 0,
        };
    },

    /**
     * Lấy top organizers theo doanh thu
     */
    async getTopOrganizers(limit: number = 10) {
        const topOrganizers = await EventRevenue.aggregate([
            {
                $group: {
                    _id: "$organizerId",
                    totalRevenue: { $sum: "$totalRevenue" },
                    totalOrganizerShare: { $sum: "$organizerShare" },
                    totalEvents: { $sum: 1 },
                    totalTicketsSold: { $sum: "$totalTicketsSold" },
                },
            },
            { $sort: { totalRevenue: -1 } },
            { $limit: limit },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "organizer",
                },
            },
            { $unwind: "$organizer" },
            {
                $project: {
                    organizerId: "$_id",
                    organizerName: "$organizer.name",
                    organizerEmail: "$organizer.email",
                    totalRevenue: 1,
                    totalOrganizerShare: 1,
                    totalEvents: 1,
                    totalTicketsSold: 1,
                },
            },
        ]);

        return topOrganizers;
    },

    /**
     * Lấy revenue theo khoảng thời gian
     */
    async getRevenueByDateRange(startDate: Date, endDate: Date) {
        const stats = await EventRevenue.aggregate([
            {
                $match: {
                    createdAt: {
                        $gte: startDate,
                        $lte: endDate,
                    },
                },
            },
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
        ]);

        return stats[0] || {
            totalRevenue: 0,
            totalPlatformFee: 0,
            totalOrganizerShare: 0,
            totalTicketsSold: 0,
            totalEvents: 0,
        };
    },
};
