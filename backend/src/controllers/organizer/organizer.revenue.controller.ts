import type { Request, Response } from "express";
import mongoose from "mongoose";
import { OrganizerRevenueService } from "../../services/organizer-revenue.service";

/**
 * Controller cho organizer revenue
 * Chỉ thêm mới, không xóa code hiện có
 */
export const OrganizerRevenueController = {
    /**
     * GET /api/organizer/revenue/overview
     * Lấy tổng quan doanh thu của organizer
     */
    async getRevenueOverview(req: Request, res: Response) {
        try {
            const organizerId = (req as any).user?._id;

            if (!organizerId) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized",
                });
            }

            const result = await OrganizerRevenueService.getOrganizerRevenueOverview(
                new mongoose.Types.ObjectId(organizerId)
            );

            return res.status(200).json(result);
        } catch (error: any) {
            console.error("Error in getRevenueOverview:", error);
            return res.status(500).json({
                success: false,
                message: error.message || "Internal server error",
            });
        }
    },

    /**
     * GET /api/organizer/revenue/events
     * Lấy danh sách sự kiện và doanh thu
     */
    async getEventRevenues(req: Request, res: Response) {
        try {
            const organizerId = (req as any).user?._id;

            if (!organizerId) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized",
                });
            }

            // Parse query params
            const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
            const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
            const isSettled = req.query.isSettled !== undefined
                ? req.query.isSettled === "true"
                : undefined;
            const sortBy = (req.query.sortBy as any) || "createdAt";
            const sortOrder = (req.query.sortOrder as any) || "desc";

            const result = await OrganizerRevenueService.getOrganizerEventRevenues(
                new mongoose.Types.ObjectId(organizerId),
                {
                    page,
                    limit,
                    isSettled,
                    sortBy,
                    sortOrder,
                }
            );

            return res.status(200).json(result);
        } catch (error: any) {
            console.error("Error in getEventRevenues:", error);
            return res.status(500).json({
                success: false,
                message: error.message || "Internal server error",
            });
        }
    },

    /**
     * GET /api/organizer/revenue/events/:eventId
     * Lấy chi tiết doanh thu của một sự kiện
     */
    async getEventRevenueDetail(req: Request, res: Response) {
        try {
            const organizerId = (req as any).user?._id;

            if (!organizerId) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized",
                });
            }

            const { eventId } = req.params;

            if (!eventId || !/^[0-9a-fA-F]{24}$/.test(eventId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid event ID format",
                });
            }

            const result = await OrganizerRevenueService.getEventRevenueDetail(
                new mongoose.Types.ObjectId(organizerId),
                new mongoose.Types.ObjectId(eventId)
            );

            return res.status(200).json(result);
        } catch (error: any) {
            console.error("Error in getEventRevenueDetail:", error);

            if (error.message.includes("not found") || error.message.includes("permission")) {
                return res.status(404).json({
                    success: false,
                    message: error.message,
                });
            }

            return res.status(500).json({
                success: false,
                message: error.message || "Internal server error",
            });
        }
    },

    /**
     * GET /api/organizer/revenue/date-range
     * Lấy doanh thu theo khoảng thời gian
     */
    async getRevenueByDateRange(req: Request, res: Response) {
        try {
            const organizerId = (req as any).user?._id;

            if (!organizerId) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized",
                });
            }

            const { startDate, endDate } = req.query;

            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: "startDate and endDate are required",
                });
            }

            const result = await OrganizerRevenueService.getRevenueByDateRange(
                new mongoose.Types.ObjectId(organizerId),
                new Date(startDate as string),
                new Date(endDate as string)
            );

            return res.status(200).json(result);
        } catch (error: any) {
            console.error("Error in getRevenueByDateRange:", error);
            return res.status(500).json({
                success: false,
                message: error.message || "Internal server error",
            });
        }
    },

    /**
     * GET /api/organizer/revenue/monthly
     * Lấy thống kê doanh thu theo tháng
     */
    async getMonthlyRevenueStats(req: Request, res: Response) {
        try {
            const organizerId = (req as any).user?._id;

            if (!organizerId) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized",
                });
            }

            const { year } = req.query;

            if (!year) {
                return res.status(400).json({
                    success: false,
                    message: "year is required",
                });
            }

            const yearNum = parseInt(year as string, 10);

            if (isNaN(yearNum) || yearNum < 2000) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid year format",
                });
            }

            const result = await OrganizerRevenueService.getMonthlyRevenueStats(
                new mongoose.Types.ObjectId(organizerId),
                yearNum
            );

            return res.status(200).json(result);
        } catch (error: any) {
            console.error("Error in getMonthlyRevenueStats:", error);
            return res.status(500).json({
                success: false,
                message: error.message || "Internal server error",
            });
        }
    },
};
