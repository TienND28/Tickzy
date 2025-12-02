import type { JwtPayload } from "jsonwebtoken";
import { verifyToken } from "../utils/jwt/jwtUtil";
import { Session } from "../models/session.model";
import { User } from "../models/user.model";

export const SessionService = {
  async validateSession(token: string) {
    const decoded = verifyToken(token);
    if (!decoded || typeof decoded === "string") return null;

    const { userId, sessionId } = decoded as JwtPayload & { sessionId: string };
    if (!userId || !sessionId) return null;

    const session = await Session.findOne({ userId, sessionId });
    if (!session) return null; // => đã logout hoặc token hết hạn

    const user = await User.findById(userId);
    if (!user) return null;

    session.lastActive = new Date();
    await session.save();

    return user;
  },

  async getAll(page = 1, limit = 20, search = "") {
    const skip = (page - 1) * limit;

    const query: any = {};

    // Nếu có search => tìm theo tên hoặc email của user
    if (search) {
      const users = await User.find({
        $or: [
          { name: new RegExp(search, "i") },
          { email: new RegExp(search, "i") },
        ],
      }).select("_id");

      query.userId = { $in: users.map((u) => u._id) };
    }

    const [data, total] = await Promise.all([
      Session.find(query)
        .populate("userId", "name email")
        .select("-sessionId")
        .skip(skip)
        .limit(limit)
        .sort({ lastActive: -1 }),
      Session.countDocuments(query),
    ]);

    return {
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  async getById(id: string) {
    const session = await Session.findById(id);
    if (!session) throw new Error("Session not found");
    return session.populate("userId", "name email");
  },

  async getSessionsByUser(userId: string) {
    const now = new Date();
    return Session.find({ userId, expiresAt: { $gt: now } })
      .sort({ lastActive: -1 })
      .lean();
  },

  async remove(id: string) {
    const session = await Session.findById(id);
    if (!session) throw new Error("Session not found");

    await session.deleteOne();
    return true;
  },

  async removeByUserId(userId: string) {
    await Session.deleteMany({ userId });
    return true;
  },

  async removeAll() {
    await Session.deleteMany();
    return true;
  },
};
