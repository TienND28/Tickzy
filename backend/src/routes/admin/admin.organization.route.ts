import { Router } from "express";
import { OrganizationController } from "../../controllers/organization/organization.controller"
import { protectRoute } from "../../middlewares/protectRoute";
import { requireAdmin } from "../../middlewares/roleCheck";
import { cloudinaryUpload } from "../../middlewares/cloudinaryUpload";

const router = Router();

router.use(protectRoute, requireAdmin);

router.get("/", OrganizationController.getAll);

router.get("/:id", OrganizationController.getOne);

router.post(
  "/",
  cloudinaryUpload([{ name: "logo", maxCount: 1 }], "organizations"),
  OrganizationController.create
);

router.put("/:id", OrganizationController.update);
router.delete("/:id", OrganizationController.delete);

export default router;
