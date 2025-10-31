import { Router } from "express";
import { OrganizationController } from "../../controllers/organization/organization.controller";
import { requireOrgRole } from "../../middlewares/roleCheck";
import { protectRoute } from "../../middlewares/protectRoute";
import { cloudinaryUpload } from "../../middlewares/cloudinaryUpload";

const router = Router();
router.use(protectRoute);

router.get("/mine", OrganizationController.findMine);

router.get(
  "/:id",
  requireOrgRole(["owner", "manager", "readonly"]),
  OrganizationController.getOne
);

router.post(
  "/",
  cloudinaryUpload([{ name: "logo", maxCount: 1 }], "organizations"),
  OrganizationController.create
);

router.use(requireOrgRole(["owner", "manager"]));

router.put("/:id", OrganizationController.update);
router.delete("/:id", OrganizationController.delete);

export default router;
