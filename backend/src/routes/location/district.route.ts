import { Router } from "express";
import { DistrictController } from "../../controllers/location/district.controller";
import { protectRoute } from "../../middlewares/protectRoute";
import { requireAdmin } from "../../middlewares/roleCheck";
import { forceQueryStatusActive } from "../../middlewares/queryFilters";

const router = Router();

router.get("/", forceQueryStatusActive, DistrictController.getAll);
router.get("/province/:id", DistrictController.getByProvince);

router.get("/all",protectRoute, requireAdmin, DistrictController.getAll);
router.get("/:id", DistrictController.getById);
// PATCH /api/districts/:id/soft-delete?force=true
router.patch("/:id/soft-delete", protectRoute, requireAdmin, DistrictController.softDelete);
router.patch("/:id/restore", protectRoute, requireAdmin, DistrictController.restore);

export default router;
