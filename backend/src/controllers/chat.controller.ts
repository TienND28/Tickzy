import type { Request, Response } from "express";
import { ChatService } from "../services/chat.service";
import { Types } from "mongoose";
import { validateInput } from "../utils/validation/validateInput";
import { IdDto } from "../dtos/id.dto";

export const ChatController = {
  async createConversation(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;

      const { id: memberId } = (await validateInput(IdDto, req.body)).data;

      const conversation = await ChatService.createConversation(
        userId,
        memberId
      );

      return res.status(200).json(conversation);
    } catch (err: any) {
      console.error("[ChatController][createConversation] Error:", err);

      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });

      return res.status(500).json({ message: err.message });
    }
  },

  async createSupportConversation(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;

      const conversation = await ChatService.createSupportConversation(
        userId
      );

      return res.status(200).json(conversation);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ message: "Server error" });
    }
  },

  async getConversations(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const data = await ChatService.getConversations(userId);
      return res.status(200).json(data);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ message: "Server error" });
    }
  },

  async getMessages(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;

      const { id: conversationId } = (await validateInput(IdDto, req.params))
        .data;

      const page = Number(req.query.page) || 1;
      const limit = Math.min(Number(req.query.limit) || 50, 200);

      const data = await ChatService.getMessages(
        conversationId,
        userId,
        page,
        limit
      );

      return res.status(200).json(data);
    } catch (err: any) {
      console.error("[ChatController][getMessages] Error:", err);

      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });

      if (err.message === "Conversation not found")
        return res.status(404).json({ message: err.message });

      if (err.message === "Forbidden")
        return res.status(403).json({ message: err.message });

      return res.status(500).json({ message: err.message });
    }
  },

  async sendMessage(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;

      const { id: conversationId } = (await validateInput(IdDto, req.params))
        .data;

      const { text } = req.body;

      const msg = await ChatService.sendMessage(userId, conversationId, text);

      return res.status(200).json(msg);
    } catch (err: any) {
      console.error("[ChatController][sendMessage] Error:", err);

      if (err.message.includes("Validation failed"))
        return res.status(400).json({ message: err.message });

      if (err.message === "Message cannot be empty")
        return res.status(400).json({ message: err.message });

      if (err.message === "Conversation not found")
        return res.status(404).json({ message: err.message });

      if (err.message === "Forbidden")
        return res.status(403).json({ message: err.message });

      return res.status(500).json({ message: err.message });
    }
  },
};
