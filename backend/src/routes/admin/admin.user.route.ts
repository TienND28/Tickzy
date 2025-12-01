import { Router } from "express";
import { AdminUserController } from "../../controllers/admin/admin.user.controller";
import { protectRoute } from "../../middlewares/protectRoute";
import { requireAdmin } from "../../middlewares/roleCheck";
import { cloudinaryUpload } from "../../middlewares/cloudinaryUpload";

const router = Router();

router.use(protectRoute, requireAdmin);

// /api/admin/users
router.get("/", AdminUserController.getAll);
router.get("/:id", AdminUserController.getById);
router.post("/", AdminUserController.create);
router.put(
  "/:id",
  cloudinaryUpload([{ name: "avatar", maxCount: 1 }], "avatars"),
  AdminUserController.update
);
router.put("/:id/role", AdminUserController.updateRole);
router.delete("/:id", AdminUserController.softDelete);
  
export default router;