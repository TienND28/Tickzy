import mongoose from "mongoose";
import { EventRevenue } from "../models/event-revenue.model";
import { Event } from "../models/event.model";
import { Order } from "../models/order.model";

/**
 * Service để quản lý doanh thu của organizer
 * Chỉ thêm mới, không xóa code hiện có
 */
export const OrganizerRevenueService = {
    /**
     * Lấy tổng quan doanh thu của organizer
     * Bao gồm: tổng doanh thu, phần của organizer, số sự kiện, số vé đã bán
     */
    async getOrganizerRevenueOverview(organizerId: mongoose.Types.ObjectId) {
        try {
            // Lấy thống kê tổng hợp
            const stats = await EventRevenue.aggregate([
                {
                    $match: {
                        organizerId: new mongoose.Types.ObjectId(organizerId),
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

            // Lấy thống kê đã phân chia (settled)
            const settledStats = await EventRevenue.aggregate([
                {
                    $match: {
                        organizerId: new mongoose.Types.ObjectId(organizerId),
                        isSettled: true,
                    },
                },
                {
                    $group: {
                        _id: null,
                        settledRevenue: { $sum: "$totalRevenue" },
                        settledOrganizerShare: { $sum: "$organizerShare" },
                        settledEvents: { $sum: 1 },
                    },
                },
            ]);

            // Lấy thống kê chưa phân chia (pending)
            const pendingStats = await EventRevenue.aggregate([
                {
                    $match: {
                        organizerId: new mongoose.Types.ObjectId(organizerId),
                        isSettled: false,
                    },
                },
                {
                    $group: {
                        _id: null,
                        pendingRevenue: { $sum: "$totalRevenue" },
                        pendingOrganizerShare: { $sum: "$organizerShare" },
                        pendingEvents: { $sum: 1 },
                    },
                },
            ]);

            return {
                success: true,
                data: {
                    total: stats[0] || {
                        totalRevenue: 0,
                        totalPlatformFee: 0,
                        totalOrganizerShare: 0,
                        totalTicketsSold: 0,
                        totalEvents: 0,
                    },
                    settled: settledStats[0] || {
                        settledRevenue: 0,
                        settledOrganizerShare: 0,
                        settledEvents: 0,
                    },
                    pending: pendingStats[0] || {
                        pendingRevenue: 0,
                        pendingOrganizerShare: 0,
                        pendingEvents: 0,
                    },
                    currency: "VND",
                },
            };
        } catch (error: any) {
            throw new Error(`Failed to get organizer revenue overview: ${error.message}`);
        }
    },

    /**
     * Lấy danh sách sự kiện và doanh thu của organizer
     * Có phân trang và filter
     */
    async getOrganizerEventRevenues(
        organizerId: mongoose.Types.ObjectId,
        options: {
            page?: number;
            limit?: number;
            isSettled?: boolean;
            sortBy?: "createdAt" | "totalRevenue" | "eventEndTime";
            sortOrder?: "asc" | "desc";
        } = {}
    ) {
        try {
            const {
                page = 1,
                limit = 10,
                isSettled,
                sortBy = "createdAt",
                sortOrder = "desc",
            } = options;

            const skip = (page - 1) * limit;

            // Build query
            const query: any = {
                organizerId: new mongoose.Types.ObjectId(organizerId),
            };

            if (isSettled !== undefined) {
                query.isSettled = isSettled;
            }

            // Build sort
            const sort: any = {};
            sort[sortBy] = sortOrder === "asc" ? 1 : -1;

            // Lấy danh sách
            const eventRevenues = await EventRevenue.find(query)
                .populate("eventId", "name startTime endTime eventImage")
                .sort(sort)
                .skip(skip)
                .limit(limit)
                .lean();

            // Đếm tổng số
            const total = await EventRevenue.countDocuments(query);

            return {
                success: true,
                data: {
                    eventRevenues,
                    pagination: {
                        total,
                        page,
                        limit,
                        totalPages: Math.ceil(total / limit),
                    },
                },
            };
        } catch (error: any) {
            throw new Error(`Failed to get organizer event revenues: ${error.message}`);
        }
    },

    /**
     * Lấy chi tiết doanh thu của một sự kiện cụ thể
     */
    async getEventRevenueDetail(
        organizerId: mongoose.Types.ObjectId,
        eventId: mongoose.Types.ObjectId
    ) {
        try {
            // Kiểm tra event có thuộc organizer không
            const event = await Event.findOne({
                _id: eventId,
                organizerId: organizerId,
            }).lean();

            if (!event) {
                throw new Error("Event not found or you don't have permission");
            }

            // Lấy revenue record
            const eventRevenue = await EventRevenue.findOne({ eventId })
                .populate("eventId", "name startTime endTime eventImage ticketTypes")
                .lean();

            if (!eventRevenue) {
                // Nếu chưa có revenue record, trả về dữ liệu rỗng
                return {
                    success: true,
                    data: {
                        eventRevenue: null,
                        event,
                        message: "No revenue data yet for this event",
                    },
                };
            }

            // Lấy thống kê orders
            const orderStats = await Order.aggregate([
                {
                    $match: {
                        eventId: new mongoose.Types.ObjectId(eventId),
                        status: "PAID",
                    },
                },
                {
                    $group: {
                        _id: "$ticketTypeName",
                        totalQuantity: { $sum: "$quantity" },
                        totalAmount: { $sum: "$totalAmount" },
                        orderCount: { $sum: 1 },
                    },
                },
            ]);

            return {
                success: true,
                data: {
                    eventRevenue,
                    event,
                    orderStats,
                },
            };
        } catch (error: any) {
            throw new Error(`Failed to get event revenue detail: ${error.message}`);
        }
    },

    /**
     * Lấy doanh thu theo khoảng thời gian
     */
    async getRevenueByDateRange(
        organizerId: mongoose.Types.ObjectId,
        startDate: Date,
        endDate: Date
    ) {
        try {
            // Lấy các event revenues trong khoảng thời gian
            const eventRevenues = await EventRevenue.find({
                organizerId: new mongoose.Types.ObjectId(organizerId),
                createdAt: {
                    $gte: startDate,
                    $lte: endDate,
                },
            })
                .populate("eventId", "name startTime endTime")
                .sort({ createdAt: -1 })
                .lean();

            // Tính tổng
            const summary = eventRevenues.reduce(
                (acc, rev) => {
                    acc.totalRevenue += rev.totalRevenue;
                    acc.totalPlatformFee += rev.platformFee;
                    acc.totalOrganizerShare += rev.organizerShare;
                    acc.totalTicketsSold += rev.totalTicketsSold;
                    acc.totalEvents += 1;
                    return acc;
                },
                {
                    totalRevenue: 0,
                    totalPlatformFee: 0,
                    totalOrganizerShare: 0,
                    totalTicketsSold: 0,
                    totalEvents: 0,
                }
            );

            return {
                success: true,
                data: {
                    dateRange: {
                        startDate,
                        endDate,
                    },
                    summary,
                    eventRevenues,
                },
            };
        } catch (error: any) {
            throw new Error(`Failed to get revenue by date range: ${error.message}`);
        }
    },

    /**
     * Lấy thống kê doanh thu theo tháng
     */
    async getMonthlyRevenueStats(
        organizerId: mongoose.Types.ObjectId,
        year: number
    ) {
        try {
            const stats = await EventRevenue.aggregate([
                {
                    $match: {
                        organizerId: new mongoose.Types.ObjectId(organizerId),
                        createdAt: {
                            $gte: new Date(`${year}-01-01`),
                            $lte: new Date(`${year}-12-31`),
                        },
                    },
                },
                {
                    $group: {
                        _id: { $month: "$createdAt" },
                        totalRevenue: { $sum: "$totalRevenue" },
                        totalOrganizerShare: { $sum: "$organizerShare" },
                        totalTicketsSold: { $sum: "$totalTicketsSold" },
                        eventCount: { $sum: 1 },
                    },
                },
                {
                    $sort: { _id: 1 },
                },
            ]);

            // Tạo mảng 12 tháng với dữ liệu mặc định
            const monthlyData = Array.from({ length: 12 }, (_, i) => {
                const monthData = stats.find((s) => s._id === i + 1);
                return {
                    month: i + 1,
                    totalRevenue: monthData?.totalRevenue || 0,
                    totalOrganizerShare: monthData?.totalOrganizerShare || 0,
                    totalTicketsSold: monthData?.totalTicketsSold || 0,
                    eventCount: monthData?.eventCount || 0,
                };
            });

            return {
                success: true,
                data: {
                    year,
                    monthlyData,
                },
            };
        } catch (error: any) {
            throw new Error(`Failed to get monthly revenue stats: ${error.message}`);
        }
    },
};
