import express from "express";
import { AdminRevenueController } from "../controllers/admin/admin.revenue.controller";
import { protectRoute } from "../middlewares/protectRoute";
import { requireAdmin } from "../middlewares/roleCheck";

const router = express.Router();

/**
 * Tất cả routes này chỉ dành cho ADMIN
 * Quản lý doanh thu từ sự kiện và phân chia 80/20
 */

// GET /api/admin/revenue/overview - Lấy tổng quan doanh thu
router.get(
    "/overview",
    protectRoute,
    requireAdmin,
    AdminRevenueController.getRevenueOverview
);

// GET /api/admin/revenue/pending-settlements - Lấy danh sách sự kiện cần phân chia
router.get(
    "/pending-settlements",
    protectRoute,
    requireAdmin,
    AdminRevenueController.getPendingSettlements
);

// POST /api/admin/revenue/settle/:eventId - Phân chia doanh thu cho 1 sự kiện
router.post(
    "/settle/:eventId",
    protectRoute,
    requireAdmin,
    AdminRevenueController.settleEventRevenue
);

// POST /api/admin/revenue/auto-settle - Tự động phân chia tất cả sự kiện đã kết thúc
router.post(
    "/auto-settle",
    protectRoute,
    requireAdmin,
    AdminRevenueController.autoSettleAll
);

// GET /api/admin/revenue/event/:eventId - Lấy thống kê doanh thu của 1 sự kiện
router.get(
    "/event/:eventId",
    protectRoute,
    requireAdmin,
    AdminRevenueController.getEventRevenueStats
);

export default router;
