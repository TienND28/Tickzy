import { Router } from "express";
import { FeedbackController } from "../controllers/feedback.controller";
import { protectRoute } from "../middlewares/protectRoute";
import { cloudinaryUpload } from "../middlewares/cloudinaryUpload";
import { requireEventOrganizer } from "../middlewares/roleCheck";

const router = Router();

// GET /api/feedback/:eventId - Xem feedback của event (chỉ admin hoặc organizer của event đó)
router.get("/:eventId", protectRoute, requireEventOrganizer, FeedbackController.getByEvent);

// POST /api/feedback/:eventId - Tạo feedback cho event
router.post(
  "/events/:eventId",
  protectRoute,
  cloudinaryUpload([{ name: "images", maxCount: 5 }], "feedback-images"),
  FeedbackController.create
);

// DELETE /api/feedback/:id - Xóa feedback
router.delete("/:id", protectRoute, FeedbackController.delete);

export default router;