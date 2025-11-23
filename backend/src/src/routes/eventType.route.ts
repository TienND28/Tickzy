import { Router } from "express";
import { protectRoute } from "../middlewares/protectRoute";
import { EventTypeController } from "../controllers/eventType/eventType.controller";

const router = Router();

router.get("/search", EventTypeController.search);
router.get("/", EventTypeController.getAll);
router.get("/:id", EventTypeController.getById);

router.use(protectRoute);

router.post("/", EventTypeController.create);
router.put("/:id", EventTypeController.update);
router.delete("/:id", EventTypeController.remove);

export default router;
