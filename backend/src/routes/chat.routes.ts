import { Router } from "express";
import { protectRoute } from "../middlewares/protectRoute";
import { ChatController } from "../controllers/chat.controller";

const router = Router();

router.use(protectRoute);

// Conversations
router.post("/conversations/support", ChatController.createSupportConversation);
router.get("/conversations", ChatController.getConversations);

// Messages
router.post(
  "/conversations/:id/messages",
  ChatController.sendMessage
);

router.get(
  "/conversations/:id/messages",
  ChatController.getMessages
);

// Mark as read
router.put(
  "/conversations/:id/read",
  ChatController.markAsRead
);

export default router;
