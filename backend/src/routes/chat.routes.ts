import { Router } from "express";
import { protectRoute } from "../middlewares/protectRoute";
import { ChatController } from "../controllers/chat.controller";

const router = Router();

router.use(protectRoute);

// Conversations
router.post("/conversations", ChatController.createConversation);
router.post("/conversations/support", ChatController.createSupportConversation);
router.get("/conversations", ChatController.getConversations);

// Messages
router.post(
  "/conversations/:conversationId/messages",
  ChatController.sendMessage
);

router.get(
  "/conversations/:conversationId/messages",
  ChatController.getMessages
);

export default router;
