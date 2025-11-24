import express from "express";
import { protectRoute } from "../middlewares/protectRoute";
import { SessionController } from "../controllers/session.controller";
import { requireAdmin } from "../middlewares/roleCheck";

const router = express.Router();

router.use(protectRoute, requireAdmin);

router.get("/", SessionController.getAll);
router.get("/:id", SessionController.getById);
router.get("/user/:id", SessionController.getSessionsByUser);

router.delete("/:id", SessionController.removeById);
router.delete("/user/:id", SessionController.removeByUserId);
router.delete("/", SessionController.removeAll);

export default router;
