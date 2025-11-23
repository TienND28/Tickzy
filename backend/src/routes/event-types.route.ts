import { Router } from "express";
import { EventTypeController } from "../controllers/eventType.controller";

const router = Router();

// Public endpoints for frontend
router.get("/", EventTypeController.getAll);
router.get("/:id", EventTypeController.getById);

export default router;
