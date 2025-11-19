import { Types } from "mongoose";
import { Conversation } from "../models/chat.model";
import { Message } from "../models/message.model";
import { User } from "../models/user.model";

export const ChatService = {
  // ================================
  // Create Conversation
  // ================================
  async createConversation(userId: string, memberId: string) {
    let conversation = await Conversation.findOne({
      members: { $all: [userId, memberId] },
    })
      .populate("members", "fullName profileImage email")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "fullName profileImage email" },
      });

    if (conversation) return conversation;

    conversation = await Conversation.create({
      members: [userId, memberId],
    });

    return conversation.populate("members", "fullName profileImage email");
  },

  // ================================
  // Support Conversation
  // ================================
  async createSupportConversation(userId: string) {
    const admins = await User.find({ role: "admin" }).select("_id");
    const adminIds = admins.map((a) => a._id.toString());

    let conversation = await Conversation.findOne({
      type: "support",
      members: { $all: [userId, ...adminIds] },
    }).populate("members", "fullName profileImage email");

    if (conversation) return conversation;

    conversation = await Conversation.create({
      type: "support",
      members: [userId, ...adminIds],
    });

    return conversation.populate("members", "fullName profileImage email");
  },

  // ================================
  // All Conversations
  // ================================
  async getConversations(userId: string) {
    const conversations = await Conversation.find({ members: userId })
      .populate("members", "fullName profileImage email")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "fullName profileImage email" },
      })
      .sort({ updatedAt: -1 });

    return conversations.map((conv: any) => {
      const otherUser = conv.members.find(
        (m: any) => m._id.toString() !== userId
      );
      return { ...conv.toObject(), otherUser };
    });
  },

  // ================================
  // Get Messages
  // ================================
  async getMessages(
    conversationId: string,
    userId: string,
    page: number,
    limit: number
  ) {
    const conv = await Conversation.findById(conversationId);
    if (!conv) throw new Error("Conversation not found");

    if (!conv.members.some((m) => m.toString() === userId))
      throw new Error("Forbidden");

    const skip = (page - 1) * limit;

    const [messages, total] = await Promise.all([
      Message.find({ conversationId })
        .populate("sender", "fullName profileImage email")
        .sort({ createdAt: 1 })
        .skip(skip)
        .limit(limit),
      Message.countDocuments({ conversationId }),
    ]);

    return {
      data: messages.reverse(),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  // ================================
  // Send Message
  // ================================
  async sendMessage(senderId: string, conversationId: string, text: string) {
    if (!text || !text.trim()) {
      throw new Error("Message cannot be empty");
    }

    const conv = await Conversation.findById(conversationId);
    if (!conv) throw new Error("Conversation not found");

    if (!conv.members.some((m) => m.toString() === senderId))
      throw new Error("Forbidden");

    const message = await Message.create({
      conversationId,
      sender: senderId,
      text: text.trim(),
    });

    conv.lastMessage = message._id as Types.ObjectId;
    await conv.save();

    return message.populate("sender", "fullName profileImage email");
  },

  async getConversationById(conversationId: string) {
    return Conversation.findById(conversationId)
      .populate("members", "fullName profileImage email")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "fullName profileImage email" },
      });
  },
};
