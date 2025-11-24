import { Router } from "express";
import { EventController } from "../controllers/event/event.controller";
import { protectRoute } from "../middlewares/protectRoute";
import { cloudinaryUpload } from "../middlewares/cloudinaryUpload";

const router = Router();

router.get("/search", EventController.search);
router.get("/", EventController.getAll);
router.get("/:id", EventController.getById);

router.use(protectRoute);

router.post(
  "/",
  cloudinaryUpload(
    [
      { name: "eventImage", maxCount: 1 },
      { name: "coverImage", maxCount: 1 },
      { name: "organizerLogo", maxCount: 1 }
    ],
    "events"
  ),
  EventController.create
);

router.post("/:id/submit-approval", EventController.submitForApproval);

router.put(
  "/:id",
  cloudinaryUpload(
    [
      { name: "eventImage", maxCount: 1 },
      { name: "coverImage", maxCount: 1 }
    ],
    "events"
  ),
  EventController.update
);

router.delete("/:id", EventController.remove);

export default router;
