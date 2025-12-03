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
      console.log('[Socket.IO Auth] 🔌 New connection attempt');
      console.log('[Socket.IO Auth] Headers:', {
        cookie: socket.handshake.headers.cookie ? 'present' : 'missing',
        origin: socket.handshake.headers.origin,
      });

      const token = socket.handshake.headers.cookie
        ?.split("; ")
        .find((row) => row.startsWith("jwt="))
        ?.split("=")[1];

      if (!token) {
        console.error('[Socket.IO Auth] Token not provided in cookies');
        return next(new Error("Token not provided"));
      }

      console.log('[Socket.IO Auth] Token extracted:', token.substring(0, 20) + '...');

      const decoded = jwt.verify(token, ENV.JWT_SECRET) as { userId: string; email: string };
      if (!decoded || !decoded.userId) {
        console.error('[Socket.IO Auth] Invalid token structure. Decoded:', decoded);
        return next(new Error("Invalid token"));
      }

      console.log('[Socket.IO Auth] Token decoded, user ID:', decoded.userId);

      const user = await User.findById(decoded.userId).select("-password");
      if (!user) {
        console.error('[Socket.IO Auth] User not found in database for ID:', decoded.userId);
        return next(new Error("User not found"));
      }

      console.log('[Socket.IO Auth] ✅ User authenticated:', {
        id: user._id,
        email: user.email,
        role: user.role,
      });

      (socket as any).user = user;
      next();
    } catch (error: any) {
      console.error('[Socket.IO Auth] Authentication error:', error.message);
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket: Socket) => {
    const user = (socket as any).user;
    if (!user) {
      console.error('[Socket.IO] No user attached to socket, disconnecting');
      return socket.disconnect();
    }

    const userId = user._id.toString();
    socket.join(userId);
    console.log(`[Socket.IO] User connected: ${userId} (${user.email})`);

    // Join conversation room - CRITICAL for realtime chat
    socket.on("join-room", (conversationId: string) => {
      const roomName = `conversation:${conversationId}`;
      socket.join(roomName);
      console.log(`[Socket.IO] User ${userId} joined room: ${roomName}`);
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

        // Emit to conversation room (for realtime updates)
        const roomName = `conversation:${conversationId}`;
        const messageWithConvId = {
          ...message.toObject(),
          conversationId,
        };

        io.to(roomName).emit("message:new", messageWithConvId);
        console.log(`[Socket.IO] Emitted message:new to room: ${roomName}`);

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

          console.log(`[Socket.IO] Emitted unread:update to user ${memberId}: ${unreadCount}`);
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

          console.log(`[Socket.IO] Emitted unread:update after mark_as_read to user ${memberId}: ${unreadCount}`);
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
      console.log(`[Socket.IO] User disconnected: ${userId}`);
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
