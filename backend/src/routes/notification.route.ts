import express from "express";
import { NotificationController } from "../controllers/notification.controller";
import { protectRoute } from "../middlewares/protectRoute";
import { cloudinaryUpload } from "../middlewares/cloudinaryUpload";

const router = express.Router();

router.use(protectRoute);

// GET http://localhost:8000/api/notification/types
router.get("/types", NotificationController.getAllType);

// GET http://localhost:8000/api/notifications/targets
router.get("/targets", NotificationController.getAllTarget);

// GET http://locahost:8000/api/notifications/
router.get("/", NotificationController.getAllFiltered);

// GET  http://locahost:8000/api/notifications/:id
router.get("/:id", NotificationController.getById);

// POST  http://locahost:8000/api/notifications/
router.post("/", cloudinaryUpload([{ name: "image", maxCount: 1 }], "images"), NotificationController.create);

// PUT  http://locahost:8000/api/notifications/:id
router.put("/:id", cloudinaryUpload([{ name: "image", maxCount: 1 }], "images"), NotificationController.update);

// DELETE api/notifications/:id?force=true
// DELETE api/notifications/:id
router.delete("/:id", NotificationController.softDelete);

// PATCH api/notifications/:id/restore
router.patch("/:id/restore", NotificationController.restore);

export default router;
