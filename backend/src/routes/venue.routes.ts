import express from "express";
import { VenueController } from "../controllers/venue/venue.controller";

const router = express.Router();

router.get("/", VenueController.getAll);
router.get("/:id", VenueController.getById);
router.post("/", VenueController.create);
router.put("/:id", VenueController.update);
router.delete("/:id", VenueController.remove);

export default router;
