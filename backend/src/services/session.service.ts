import { Session } from "../models/session.model";

export const SessionService = {
  async getSessionsByUser(userId: string) {
    const now = new Date();
    return Session.find({ userId, expiresAt: { $gt: now } })
      .sort({ lastActive: -1 })
      .lean();
  },
};


