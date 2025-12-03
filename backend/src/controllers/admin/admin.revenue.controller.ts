import type { Request, Response } from "express";
import {
    RevenueStatisticsService,
    RevenueSettlementService
} from "../../services/event-revenue";
import { Types } from "mongoose";


export const AdminRevenueController = {
    /**
     * GET /api/admin/revenue/overview
     * Lấy tổng quan doanh thu của admin
     */
    async getRevenueOverview(_req: Request, res: Response) {
        try {
            const overview = await RevenueStatisticsService.getAdminRevenueOverview();
            return res.status(200).json({
                status: true,
                message: "Revenue overview retrieved successfully",
                data: overview,
            });
        } catch (error: any) {
            return res.status(500).json({
                status: false,
                message: "Failed to get revenue overview",
                error: error.message,
            });
        }
    },

    /**
     * GET /api/admin/revenue/pending-settlements
     * Lấy danh sách sự kiện cần phân chia doanh thu
     */
    async getPendingSettlements(_req: Request, res: Response) {
        try {
            const pendingEvents = await RevenueSettlementService.getPendingSettlements();
            return res.status(200).json({
                status: true,
                message: "Pending settlements retrieved successfully",
                data: pendingEvents,
                total: pendingEvents.length,
            });
        } catch (error: any) {
            return res.status(500).json({
                status: false,
                message: "Failed to get pending settlements",
                error: error.message,
            });
        }
    },

    /**
     * POST /api/admin/revenue/settle/:eventId
     * Phân chia doanh thu cho một sự kiện cụ thể
     */
    async settleEventRevenue(req: Request, res: Response) {
        try {
            const { eventId } = req.params;

            if (!Types.ObjectId.isValid(eventId)) {
                return res.status(400).json({
                    status: false,
                    message: "Invalid event ID",
                });
            }

            const result = await RevenueSettlementService.settleEventRevenue(new Types.ObjectId(eventId));

            return res.status(200).json({
                status: true,
                message: "Event revenue settled successfully",
                data: result,
            });
        } catch (error: any) {
            return res.status(400).json({
                status: false,
                message: error.message || "Failed to settle event revenue",
            });
        }
    },

    /**
     * POST /api/admin/revenue/auto-settle
     * Tự động phân chia doanh thu cho tất cả sự kiện đã kết thúc
     */
    async autoSettleAll(_req: Request, res: Response) {
        try {
            const results = await RevenueSettlementService.autoSettleCompletedEvents();

            return res.status(200).json({
                status: true,
                message: `Auto settlement completed. Success: ${results.success}, Failed: ${results.failed}`,
                data: results,
            });
        } catch (error: any) {
            return res.status(500).json({
                status: false,
                message: "Failed to auto settle events",
                error: error.message,
            });
        }
    },

    /**
     * GET /api/admin/revenue/event/:eventId
     * Lấy thống kê doanh thu của một sự kiện
     */
    async getEventRevenueStats(req: Request, res: Response) {
        try {
            const { eventId } = req.params;

            if (!Types.ObjectId.isValid(eventId)) {
                return res.status(400).json({
                    status: false,
                    message: "Invalid event ID",
                });
            }

            const stats = await RevenueStatisticsService.getEventRevenueStats(new Types.ObjectId(eventId));

            if (!stats) {
                return res.status(404).json({
                    status: false,
                    message: "Event revenue not found",
                });
            }

            return res.status(200).json({
                status: true,
                message: "Event revenue stats retrieved successfully",
                data: stats,
            });
        } catch (error: any) {
            return res.status(500).json({
                status: false,
                message: "Failed to get event revenue stats",
                error: error.message,
            });
        }
    },
};
