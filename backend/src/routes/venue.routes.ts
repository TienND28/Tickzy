import express from "express";
import { VenueController } from "../controllers/venue/venue.controller";
import { protectRoute } from "../middlewares/protectRoute";
import { requireAdmin } from "../middlewares/roleCheck";
import { forceQueryStatusActive } from "../middlewares/queryFilters";

const router = express.Router();

router.get("/", forceQueryStatusActive, VenueController.getAll);
// Test examples:
// GET /api/venues/?page=1&limit=20&sortField=name&sortOrder=asc&province=xxx&district=yyy
// GET /api/venues/?page=2&limit=50&sortField=createdAt&sortOrder=desc

router.get("/all", protectRoute, requireAdmin, VenueController.getAll);
// Test examples:
// GET /api/venues/all?status=active&page=1&limit=20
// GET /api/venues/all?status=deleted&sortField=name&sortOrder=desc
// GET /api/venues/all?status=all&province=xxx&district=yyy&ward=zzz

router.get("/:id", VenueController.getById);
router.post("/", protectRoute, VenueController.create);
router.patch("/:id", protectRoute, VenueController.update);
// DELETE /api/venues/:id?force=true
router.delete("/:id", protectRoute, requireAdmin, VenueController.softDelete);
router.patch("/:id/restore", protectRoute, requireAdmin, VenueController.restore);


export default router;
