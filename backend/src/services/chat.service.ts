import { Types } from "mongoose";
import { Conversation } from "../models/chat.model";
import { Message } from "../models/message.model";
import { User } from "../models/user.model";

export const ChatService = {
  // ================================
  // Get all admin IDs
  // ================================
  async getAdminIds() {
    const admins = await User.find({ role: "admin" }).select("_id");
    return admins.map(a => a._id.toString());
  },

  // ================================
  // Create/Get Support Conversation
  // ================================
  async getOrCreateSupportConversation(userId: string) {
    const adminIds = await this.getAdminIds();

    const members = [userId, ...adminIds];

    let conversation = await Conversation.findOne({
      type: "support",
      members: { $all: members, $size: members.length }
    })
      .populate("members", "name avatar email")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "name avatar email" }
      });

    if (conversation) return conversation;

    conversation = await Conversation.create({
      type: "support",
      members
    });

    return conversation.populate("members", "name avatar email");
  },

  // ================================
  // All Conversations (list)
  // ================================
  async getConversations(userId: string, filterByRole?: "admin" | "organizer" | "attendee") {
    const userIdObj = new Types.ObjectId(userId);

    const conversations = await Conversation.find({ members: userIdObj })
      .populate({
        path: "members",
        select: "name avatar role email", // ✅ name, avatar (match User model)
      })
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "name avatar role email" } // ✅ Thêm email để biết người gửi
      })
      .sort({ updatedAt: -1 })
      .lean(); // Faster

    let filteredConversations = conversations.map((conv: any) => {
      // Tìm "other user" (người chat với mình)
      const otherUser = conv.members.find(
        (m: any) => m._id.toString() !== userId
      );

      // Chỉ trả về otherUser, không cần full members array
      return {
        _id: conv._id,
        type: conv.type,
        lastMessage: conv.lastMessage,
        createdAt: conv.createdAt,
        updatedAt: conv.updatedAt,
        otherUser
      };
    });

    // Filter by role if specified
    if (filterByRole) {
      filteredConversations = filteredConversations.filter((conv: any) =>
        conv.otherUser?.role === filterByRole
      );
    }

    // Sort theo thời gian tin nhắn gần nhất
    filteredConversations.sort((a: any, b: any) => {
      const timeA = a.lastMessage?.createdAt || a.updatedAt;
      const timeB = b.lastMessage?.createdAt || b.updatedAt;
      return new Date(timeB).getTime() - new Date(timeA).getTime();
    });

    return filteredConversations;
  },

  // ================================
  // Get Messages
  // ================================
  async getMessages(conversationId: string, userId: string, page: number, limit: number) {
    const conv = await Conversation.findById(conversationId);
    if (!conv) throw new Error("Conversation not found");

    if (!conv.members.some(m => m.toString() === userId))
      throw new Error("Forbidden");

    const skip = (page - 1) * limit;

    const [messages, total] = await Promise.all([
      Message.find({ conversationId })
        .populate("sender", "name avatar email")
        .sort({ createdAt: 1 })
        .skip(skip)
        .limit(limit),

      Message.countDocuments({ conversationId })
    ]);

    return {
      data: messages.reverse(),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  },

  // ================================
  // Send Message
  // ================================
  async sendMessage(senderId: string, conversationId: string, text: string) {
    if (!text.trim()) throw new Error("Message cannot be empty");

    const conv = await Conversation.findById(conversationId);
    if (!conv) throw new Error("Conversation not found");

    if (!conv.members.some((memberId) => memberId.equals(senderId))) {
      throw new Error("Forbidden");
    }

    const message = await Message.create({
      conversationId,
      sender: senderId,
      text: text.trim()
    });

    conv.lastMessage = message._id as Types.ObjectId;
    await conv.save();

    return message.populate("sender", "name avatar email");
  },

  async getConversationById(conversationId: string) {
    return Conversation.findById(conversationId)
      .populate("members", "name avatar email")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "name avatar email" }
      });
  },
};
