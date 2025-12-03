import { Router } from "express";
import { protectRoute } from "../middlewares/protectRoute";
import { OrderController } from "../controllers/order.controller";
import { validateBody } from "../middlewares/validateDto";
import { CreateOrderDto } from "../dtos/order.dto";

const router = Router();

// Tất cả routes đều yêu cầu authentication
router.use(protectRoute);

// POST /api/order - Tạo order và thanh toán bằng ví (có validation)
router.post("/", validateBody(CreateOrderDto), OrderController.createOrder);

// GET /api/order/my-tickets - Lấy danh sách vé đã mua với QR code
router.get("/my-tickets", OrderController.getMyTickets);

// GET /api/order/ticket/:ticketId - Xem chi tiết một vé
router.get("/ticket/:ticketId", OrderController.getTicketDetail);

// GET /api/order/filter/:filterType - Lọc orders theo trạng thái sự kiện (upcoming, past, can-review)
router.get("/filter/:filterType", OrderController.getOrdersByEventStatus);

// GET /api/order/reviewed - Lấy danh sách orders đã được đánh giá thành công
router.get("/reviewed", OrderController.getReviewedOrders);

// GET /api/order - Lấy danh sách orders của user hiện tại
router.get("/", OrderController.getMyOrders);

export default router;