import { Router } from "express";
import { FeedbackController } from "../controllers/feedback.controller";
import { protectRoute } from "../middlewares/protectRoute";
import { cloudinaryUpload } from "../middlewares/cloudinaryUpload";

const router = Router();

// GET /api/feedback - Lấy danh sách event để user chọn
router.get("/", protectRoute, FeedbackController.getEvents);

// GET /api/feedback/me - Lấy feedback của user (phải đặt trước /:eventId để tránh conflict)
router.get("/me", protectRoute, FeedbackController.getByUser);

// GET /api/feedback/:eventId - Xem feedback của event
router.get("/:eventId", FeedbackController.getByEvent);

// POST /api/feedback/:eventId - Tạo feedback cho event
router.post(
  "/:eventId",
  protectRoute,
  cloudinaryUpload([{ name: "images", maxCount: 5 }], "feedback-images"),
  FeedbackController.create
);

// DELETE /api/feedback/:id - Xóa feedback
router.delete("/:id", protectRoute, FeedbackController.delete);

export default router;
