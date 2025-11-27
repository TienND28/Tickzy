import { Server as HttpServer } from "http";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { Server } = require("socket.io");
import { Socket } from "socket.io";
import jwt from "jsonwebtoken";
import { ChatService } from "../services/chat.service";
import { User } from "../models/user.model";
import { ENV } from "./env";

export function initSocketIO(httpServer: HttpServer) {
    const io = new Server(httpServer, {
        cors: {
            origin: ENV.API_URL,
            credentials: true,
        },
    });

    io.use(async (socket: Socket, next: any) => {
        try {
            const token = socket.handshake.headers.cookie
                ?.split("; ")
                .find((row) => row.startsWith("jwt="))
                ?.split("=")[1];

            if (!token) return next(new Error("Token not provided"));

            const decoded = jwt.verify(token, ENV.JWT_SECRET) as { id: string };
            if (!decoded) return next(new Error("Invalid token"));

            const user = await User.findById(decoded.id).select("-password");
            if (!user) return next(new Error("User not found"));

            (socket as any).user = user;
            next();
        } catch {
            next(new Error("Unauthorized"));
        }
    });

    io.on("connection", (socket: Socket) => {
        const user = (socket as any).user;
        if (!user) return socket.disconnect();

        const userId = user._id.toString();
        socket.join(userId);

        socket.on("create_conversation", async ({ userId }, cb) => {
            try {
                if (!userId)
                    return cb?.({ status: "error", message: "userId required" });

                const conv = await ChatService.getOrCreateSupportConversation(userId);

                cb?.({ status: "ok", conversation: conv });
            } catch {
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
                    .find((m: any) => m.toString() !== userId)
                    ?.toString();

                if (!receiverId)
                    return cb?.({ status: "error", message: "Receiver not found" });

                // Save message
                const message = await ChatService.sendMessage(
                    userId,
                    conversationId,
                    text
                );

                // Emit to all members
                conv.members.forEach((m: any) => {
                    io.to(m.toString()).emit("receive_message", message);
                });

                cb?.({ status: "ok", message });
            } catch (err: any) {
                cb?.({ status: "error", message: err.message });
            }
        });

        socket.on("typing", async ({ conversationId }) => {
            try {
                const conv = await ChatService.getConversationById(conversationId);
                if (!conv) return;

                conv.members.forEach((m: any) => {
                    const mid = m.toString();
                    if (mid !== userId) {
                        io.to(mid).emit("typing", { conversationId, userId });
                    }
                });
            } catch { }
        });

        socket.on("disconnect", () => { });
    });

    return io;
}
