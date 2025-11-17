import { ProvinceController } from "../../controllers/location/province.controller";
import { protectRoute } from "../../middlewares/protectRoute";
import { Router } from "express";
import { requireAdmin } from "../../middlewares/roleCheck";
import { forceQueryStatusActive } from "../../middlewares/queryFilters";

const router = Router();

router.get("/", forceQueryStatusActive, ProvinceController.getAll);

// GET /api/provinces/all?status=active|deleted
router.get("/all",protectRoute, requireAdmin, ProvinceController.getAll);
router.get("/:id", ProvinceController.getById);
// PATCH /api/provinces/:id/soft-delete?force=true
router.patch("/:id/soft-delete",protectRoute, requireAdmin, ProvinceController.softDelete);
router.patch("/:id/restore",protectRoute, requireAdmin, ProvinceController.restore);

export default router;
