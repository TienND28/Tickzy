import { Router } from "express";
import { EventTypeController } from "../controllers/eventType/eventType.controller";

const router = Router();

router.get("/search", EventTypeController.search);
router.get("/", EventTypeController.getAll);
router.get("/:id", EventTypeController.getById);

// Public read-only routes only. Admin CRUD lives under /api/admin/event-types

export default router;
