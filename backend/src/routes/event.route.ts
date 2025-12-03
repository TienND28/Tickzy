import { Router } from "express";
import { EventController } from "../controllers/event/event.controller";
import { protectRoute } from "../middlewares/protectRoute";
import { cloudinaryUpload } from "../middlewares/cloudinaryUpload";
import { parseFormData } from "../middlewares/parseFormData";

const router = Router();

router.get("/search", EventController.search);
router.get("/", EventController.getAll);

// Các route cần đăng nhập
router.use(protectRoute);
router.get("/mine", EventController.getMine);

// Public: xem chi tiết event theo id
router.get("/:id", EventController.getById);

// Public: lấy danh sách loại vé của event
router.get("/:id/ticket-types", EventController.getTicketTypes);

router.post(
  "/",
  cloudinaryUpload(
    [
      { name: "eventImage", maxCount: 1 },
      { name: "coverImage", maxCount: 1 },
      { name: "organizerLogo", maxCount: 1 },
      { name: "ticketTypeImages", maxCount: 10 },
      { name: "logoOrganization", maxCount: 1 }
    ],
    "events"
  ),
  parseFormData, // Parse FormData nested objects sau khi multer xử lý files
  EventController.create
);

router.post("/:id/submit-approval", EventController.submitForApproval);

router.put(
  "/:id",
  cloudinaryUpload(
    [
      { name: "eventImage", maxCount: 1 },
      { name: "coverImage", maxCount: 1 },
      { name: "organizerLogo", maxCount: 1 },
      { name: "ticketTypeImages", maxCount: 10 },
      { name: "logoOrganization", maxCount: 1 }
    ],
    "events"
  ),
  parseFormData,
  EventController.update
);

router.delete("/:id", EventController.remove);

export default router;
