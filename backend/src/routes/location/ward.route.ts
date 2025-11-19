import { Router } from "express";
import { WardController } from "../../controllers/location/ward.controller";
import { protectRoute } from "../../middlewares/protectRoute";
import { requireAdmin } from "../../middlewares/roleCheck";
import { forceQueryStatusActive } from "../../middlewares/queryFilters";

const router = Router();

router.get("/", forceQueryStatusActive, WardController.getAll);
router.get("/district/:id", WardController.getByDistrict);

router.get("/all", protectRoute, requireAdmin, WardController.getAll);
router.get("/:id", WardController.getById);
// PATCH /api/wards/:id/soft-delete?force=true
router.patch("/:id/soft-delete",protectRoute, requireAdmin, WardController.softDelete);
router.patch("/:id/restore",protectRoute, requireAdmin, WardController.restore);

export default router;
