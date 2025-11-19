import { Router } from "express";
import { AdminEventController } from "../../controllers/admin/admin.event.controller";
import { AdminApprovalController } from "../../controllers/admin/admin.approval.controller";
import { protectRoute } from "../../middlewares/protectRoute";

const router = Router();

// Protect all routes
router.use(protectRoute);

// GET /api/admin/events?status=&q=&startDate=&endDate=&page=&limit=
router.get("/", AdminEventController.getAll);

// POST /api/admin/events/:id/approve - Approve an event
router.post("/:id/approve", AdminApprovalController.approveEvent);

// POST /api/admin/events/:id/reject - Reject an event
router.post("/:id/reject", AdminApprovalController.rejectEvent);

export default router;
