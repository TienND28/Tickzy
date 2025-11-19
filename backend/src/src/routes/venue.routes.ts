import express from "express";
import { VenueController } from "../controllers/venue/venue.controller";
import { protectRoute } from "../middlewares/protectRoute";

const router = express.Router();

router.use(protectRoute); 

router.get("/", VenueController.getAll);
router.get("/:id", VenueController.getById);
router.post("/", VenueController.create);
router.put("/:id", VenueController.update);
router.delete("/:id", VenueController.remove);

export default router;
