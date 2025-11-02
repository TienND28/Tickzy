import { Router } from "express";
import { protectRoute } from "../../middlewares/protectRoute";
import { UserProfileController } from "../../controllers/user/user.profile.controller";

const router = Router();

router.use(protectRoute); 

router.get("/profile", UserProfileController.getProfile);
router.put("/profile", UserProfileController.updateProfile);

export default router;
