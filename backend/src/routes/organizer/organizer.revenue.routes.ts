import { Router } from "express";
import { OrganizerRevenueController } from "../../controllers/organizer/organizer.revenue.controller";
import { protectRoute } from "../../middlewares/protectRoute";

/**
 * Routes cho organizer revenue
 * Chỉ thêm mới, không xóa code hiện có
 */
const router = Router();

// Tất cả routes đều yêu cầu authentication
router.use(protectRoute);

// GET /api/organizer/revenue/overview - Lấy tổng quan doanh thu
router.get("/overview", OrganizerRevenueController.getRevenueOverview);

// GET /api/organizer/revenue/events - Lấy danh sách sự kiện và doanh thu
router.get("/events", OrganizerRevenueController.getEventRevenues);

// GET /api/organizer/revenue/events/:eventId - Lấy chi tiết doanh thu của một sự kiện
router.get("/events/:eventId", OrganizerRevenueController.getEventRevenueDetail);

// GET /api/organizer/revenue/date-range - Lấy doanh thu theo khoảng thời gian
router.get("/date-range", OrganizerRevenueController.getRevenueByDateRange);

// GET /api/organizer/revenue/monthly - Lấy thống kê doanh thu theo tháng
router.get("/monthly", OrganizerRevenueController.getMonthlyRevenueStats);

export default router;
