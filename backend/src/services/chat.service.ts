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
      .populate("members", "fullName profileImage email")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "fullName profileImage email" }
      });

    if (conversation) return conversation;

    conversation = await Conversation.create({
      type: "support",
      members
    });

    return conversation.populate("members", "fullName profileImage email");
  },

  // ================================
  // All Conversations (list)
  // ================================
  async getConversations(userId: string, filterByRole?: "admin" | "organizer" | "attendee") {
    const conversations = await Conversation.find({ members: userId })
      .populate({
        path: "members",
        select: "fullName profileImage email role",
        match: { _id: { $ne: userId } }
      })
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "fullName profileImage email" }
      })
      .sort({ updatedAt: -1 });

    let filteredConversations = conversations.map((conv: any) => {
      const otherUser = conv.members.find(
        (m: any) => m._id.toString() !== userId
      );
      return { ...conv.toObject(), otherUser };
    });

    if (filterByRole) {
      filteredConversations = filteredConversations.filter((conv: any) => {
        return conv.members.some((member: any) =>
          member._id.toString() !== userId && member.role === filterByRole
        );
      });
    }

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
        .populate("sender", "fullName profileImage email")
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

    return message.populate("sender", "fullName profileImage email");
  },

  async getConversationById(conversationId: string) {
    return Conversation.findById(conversationId)
      .populate("members", "fullName profileImage email")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "fullName profileImage email" }
      });
  },
};
