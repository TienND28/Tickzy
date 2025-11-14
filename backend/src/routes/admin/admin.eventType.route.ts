import { Router } from "express";
import { AdminEventTypeController } from "../../controllers/admin/admin.eventType.controller";
import { protectRoute } from "../../middlewares/protectRoute";
import { requireAdmin } from "../../middlewares/roleCheck";

const router = Router();

router.use(protectRoute, requireAdmin);

// /api/admin/event-types
router.get("/", AdminEventTypeController.getAll);
router.get("/:id", AdminEventTypeController.getById);
router.post("/", AdminEventTypeController.create);
router.put("/:id", AdminEventTypeController.update);
router.delete("/:id", AdminEventTypeController.deactivate);

export default router;
