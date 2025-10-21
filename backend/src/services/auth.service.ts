import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import type { Request, Response } from "express";
import { User } from "../models/user.model";
import { LoginLog } from "../models/loginLog.model";
import { generateToken, verifyToken } from "../utils/jwt/jwtUtil";
import type { JwtPayload } from "jsonwebtoken";

export const AuthService = {
  async findUserByEmail(email: string) {
    return User.findOne({ email: email.toLowerCase() });
  },

  async verifyPassword(plain: string, hashed: string) {
    return bcrypt.compare(plain, hashed);
  },

  async issueToken(userId: string, sessionId: string, res: Response) {
    return generateToken(userId, res, { sessionId });
  },

  async logSuccess(userId: string, email: string, req: Request) {
    await LoginLog.create({
      userId,
      email,
      status: "success",
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
  },

  async logFailure(email: string, reason: string, req: Request, userId?: string) {
    await LoginLog.create({
      userId,
      email,
      status: "failed",
      failureReason: reason,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
  },

  async loginWithEmail(email: string, password: string, req: Request, res: Response) {
    const user = await this.findUserByEmail(email);
    if (!user) {
      await this.logFailure(email, "User not found", req);
      throw new Error("Account does not exist");
    }

    const isPasswordValid = await this.verifyPassword(password, user.password);
    if (!isPasswordValid) {
      await this.logFailure(email, "Invalid password", req, String(user._id));
      throw new Error("Incorrect email or password");
    }

    if (user.currentSessionId) {
      const token = req.cookies?.jwt;
      const decoded = token ? verifyToken(token) : null;

      if (
        decoded &&
        typeof decoded !== "string" &&
        (decoded as JwtPayload).sessionId === user.currentSessionId
      ) {
        throw new Error("Account is already logged in on another device");
      }
    }

    const newSessionId = randomUUID();
    user.currentSessionId = newSessionId;
    user.lastLoginAt = new Date();
    await user.save();

    const token = await this.issueToken(String(user._id), newSessionId, res);
    await this.logSuccess(String(user._id), user.email, req);

    return {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      token,
    };
  },

  async logout(userId: string, res?: Response) {
    const user = await User.findById(userId);
    if (!user) throw new Error("User not found");

    user.currentSessionId = null;
    await user.save();

    if (res) res.clearCookie("jwt");

    await LoginLog.create({
      userId,
      email: user.email,
      status: "success",
      failureReason: "User logout",
    });

    return { message: "Logout successful" };
  },

  async validateSession(token: string) {
    const decoded = verifyToken(token);
    if (!decoded || typeof decoded === "string") return null;

    const { userId, sessionId } = decoded as JwtPayload & { sessionId: string };
    if (!userId || !sessionId) return null;

    const user = await User.findById(userId);
    if (!user || user.currentSessionId !== sessionId) return null;

    return user;
  },
};
