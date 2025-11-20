import { Router } from "express";
import { protectRoute } from "../../middlewares/protectRoute";
import { UserProfileController } from "../../controllers/user/user.profile.controller";
import { cloudinaryUpload } from "../../middlewares/cloudinaryUpload";

const router = Router();

router.use(protectRoute); 

router.get("/profile", UserProfileController.getProfile);
router.put(
  "/profile",
  cloudinaryUpload([{ name: "avatar", maxCount: 1 }], "avatars"),
  UserProfileController.updateProfile
);

export default router;
