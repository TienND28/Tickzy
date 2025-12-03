import { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";
import jwt from "jsonwebtoken";
import { ChatService } from "../services/chat.service";
import { User } from "../models/user.model";
import { ENV } from "./env";

let io: Server;

export function initSocketIO(httpServer: HttpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: ENV.CLIENT_URL,
      credentials: true,
    },
  });

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.headers.cookie
        ?.split("; ")
        .find((row) => row.startsWith("jwt="))
        ?.split("=")[1];

      if (!token) {
        return next(new Error("Token not provided"));
      }

      const decoded = jwt.verify(token, ENV.JWT_SECRET) as { userId: string; email: string };
      if (!decoded || !decoded.userId) {
        return next(new Error("Invalid token"));
      }

      const user = await User.findById(decoded.userId).select("-password");
      if (!user) {
        return next(new Error("User not found"));
      }

      (socket as any).user = user;
      next();
    } catch (error: any) {
      console.error('[Socket.IO] Auth error:', error.message);
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket: Socket) => {
    const user = (socket as any).user;
    if (!user) {
      return socket.disconnect();
    }

    const userId = user._id.toString();
    socket.join(userId);
    console.log(`[Socket.IO] ✅ Connected: ${user.email}`);

    // Join conversation room
    socket.on("join-room", (conversationId: string) => {
      socket.join(`conversation:${conversationId}`);
    });

    socket.on("create_conversation", async ({ userId }, cb) => {
      try {
        if (!userId)
          return cb?.({ status: "error", message: "userId required" });

        const conv = await ChatService.getOrCreateSupportConversation(userId);

        cb?.({ status: "ok", conversation: conv });
      } catch (error: any) {
        console.error('[Socket.IO] Error creating conversation:', error.message);
        cb?.({ status: "error", message: "Server error" });
      }
    });

    socket.on("send_message", async (data, cb) => {
      try {
        const { conversationId, text } = data;

        if (!conversationId || !text)
          return cb?.({
            status: "error",
            message: "conversationId & text required",
          });

        const conv = await ChatService.getConversationById(conversationId);
        if (!conv)
          return cb?.({ status: "error", message: "Conversation not found" });

        // Receiver
        const receiverId = conv.members
          .find((m) => m.toString() !== userId)
          ?.toString();

        if (!receiverId)
          return cb?.({ status: "error", message: "Receiver not found" });

        // Save message
        const message = await ChatService.sendMessage(
          userId,
          conversationId,
          text
        );

        // Emit to conversation room
        const roomName = `conversation:${conversationId}`;
        const messageWithConvId = {
          ...message.toObject(),
          conversationId,
        };

        io.to(roomName).emit("message:new", messageWithConvId);

        // Get updated conversation to get unread counts
        const updatedConv = await ChatService.getConversationById(conversationId);

        // Emit unread count update to all members
        updatedConv?.members.forEach((member: any) => {
          const memberId = member._id.toString();
          const unreadCount = updatedConv.unreadCount?.get(memberId) || 0;

          io.to(memberId).emit("unread:update", {
            conversationId,
            unreadCount
          });
        });

        cb?.({ status: "ok", message });
      } catch (err: any) {
        console.error('[Socket.IO] Error sending message:', err.message);
        cb?.({ status: "error", message: err.message });
      }
    });

    socket.on("typing", async ({ conversationId }) => {
      try {
        const conv = await ChatService.getConversationById(conversationId);
        if (!conv) return;

        conv.members.forEach((m) => {
          const mid = m.toString();
          if (mid !== userId) {
            io.to(mid).emit("typing", { conversationId, userId });
          }
        });
      } catch (error: any) {
        console.error('[Socket.IO] Error handling typing:', error.message);
      }
    });

    socket.on("mark_as_read", async ({ conversationId }, cb) => {
      try {
        if (!conversationId) {
          return cb?.({ status: "error", message: "conversationId required" });
        }

        // Mark messages as read
        const result = await ChatService.markAsRead(conversationId, userId);

        // Get updated conversation
        const updatedConv = await ChatService.getConversationById(conversationId);

        // Emit unread count update to all members
        updatedConv?.members.forEach((member: any) => {
          const memberId = member._id.toString();
          const unreadCount = updatedConv.unreadCount?.get(memberId) || 0;

          io.to(memberId).emit("unread:update", {
            conversationId,
            unreadCount
          });
        });

        // Also emit to conversation room that messages were read
        const roomName = `conversation:${conversationId}`;
        io.to(roomName).emit("messages:read", {
          conversationId,
          userId
        });

        cb?.({ status: "ok", ...result });
      } catch (error: any) {
        console.error('[Socket.IO] Error marking as read:', error.message);
        cb?.({ status: "error", message: error.message });
      }
    });

    socket.on("disconnect", () => {
      console.log(`[Socket.IO] ❌ Disconnected: ${user.email}`);
    });
  });

  console.log('[Socket.IO] Socket.IO server initialized');
  return io;
}

export const getIO = () => {
  if (!io) {
    throw new Error("Socket.io not initialized!");
  }
  return io;
};
