import { Router } from "express";
import { FeedbackController } from "../controllers/feedback.controller";
import { protectRoute } from "../middlewares/protectRoute";
import { cloudinaryUpload } from "../middlewares/cloudinaryUpload";

const router = Router();

router.post(
  "/",
  protectRoute,
  cloudinaryUpload([{ name: "images", maxCount: 5 }], "feedback-images"),
  FeedbackController.create
);

router.get("/event/:eventId", FeedbackController.getByEvent);

router.get("/me", protectRoute, FeedbackController.getByUser);

router.delete("/:id", protectRoute, FeedbackController.delete);

export default router;
