import { Router } from "express";
import { AdminUserController } from "../../controllers/admin/admin.user.controller";
import { protectRoute } from "../../middlewares/protectRoute";
import { requireAdmin } from "../../middlewares/roleCheck";

const router = Router();

router.use(protectRoute, requireAdmin);

// /api/admin/users
router.get("/", AdminUserController.getAll);
router.get("/:id", AdminUserController.getById);
router.post("/", AdminUserController.create);
router.put("/:id", AdminUserController.update);
router.delete("/:id", AdminUserController.deactivate);

export default router;