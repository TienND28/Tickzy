import type { Request, Response } from "express";
import { ChatService } from "../services/chat.service";
import { validateInput } from "../utils/validation/validateInput";
import { IdDto } from "../dtos/id.dto";

export const ChatController = {
  async createSupportConversation(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;

      const conversation = await ChatService.getOrCreateSupportConversation(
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
      const userRole = (req as any).user.role;

      const requestedFilter = req.query.role as
        | "admin"
        | "organizer"
        | "attendee"
        | undefined;

      if (
        requestedFilter &&
        !["admin", "organizer", "attendee"].includes(requestedFilter)
      ) {
        return res.status(400).json({
          message: "Invalid role. Must be one of: admin, organizer, attendee",
        });
      }

      let roleFilter: "admin" | "organizer" | "attendee" | undefined =
        undefined;

      if (userRole === "admin" || userRole === "organizer") {
        roleFilter = requestedFilter;
      } else if (userRole === "attendee" && requestedFilter) {
        roleFilter = undefined;

        console.log(
          `[Security] Attendee ${userId} attempted to use role filter: ${requestedFilter}`
        );
      }

      const data = await ChatService.getConversations(userId, roleFilter);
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

      if (err.message.includes("Validation failed")) {
        return res.status(400).json({
          message: err.message,
          details: err.details || []
        });
      }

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

      if (err.message.includes("Validation failed")) {
        return res.status(400).json({
          message: err.message,
          details: err.details || [] // ✅ Thêm chi tiết lỗi validation
        });
      }

      if (err.message === "Message cannot be empty")
        return res.status(400).json({ message: err.message });

      if (err.message === "Conversation not found")
        return res.status(404).json({ message: err.message });

      if (err.message === "Forbidden")
        return res.status(403).json({ message: err.message });

      return res.status(500).json({ message: err.message });
    }
  },

  async markAsRead(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;

      const { id: conversationId } = (await validateInput(IdDto, req.params))
        .data;

      const result = await ChatService.markAsRead(conversationId, userId);

      return res.status(200).json(result);
    } catch (err: any) {
      console.error("[ChatController][markAsRead] Error:", err);

      if (err.message.includes("Validation failed")) {
        return res.status(400).json({
          message: err.message,
          details: err.details || []
        });
      }

      if (err.message === "Conversation not found")
        return res.status(404).json({ message: err.message });

      if (err.message === "Forbidden")
        return res.status(403).json({ message: err.message });

      return res.status(500).json({ message: err.message });
    }
  },
};
