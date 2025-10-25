import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import type { Request, Response } from "express";
import type { JwtPayload } from "jsonwebtoken";
import { User } from "../models/user.model";
import { Session } from "../models/session.model";
import { LoginLog } from "../models/loginLog.model";
import { generateToken, verifyToken } from "../utils/jwt/jwtUtil";
import { AUTH_CONFIG } from "../configs/auth.config";

export const AuthService = {
  /** ────────────────────────────────
   *   Utility Methods
   *  ──────────────────────────────── */
  async findUserByEmail(email: string) {
    return User.findOne({ email: email.toLowerCase() });
  },

  async hashPassword(password: string) {
    return bcrypt.hash(password, 12);
  },

  async verifyPassword(plain: string, hashed?: string) {
    // If there's no hashed password stored (e.g., OAuth user), verification fails
    if (!hashed) return false;
    return bcrypt.compare(plain, hashed);
  },
  /** ────────────────────────────────
   *   User Management
   *  ──────────────────────────────── */
  async createUser({
    email,
    password,
    role = "attendee",
    name,
  }: {
    email: string;
    password: string;
    role?: "admin" | "organizer" | "attendee";
    name: string;
  }) {
    const existingUser = await this.findUserByEmail(email);
    if (existingUser) throw new Error("Email already exists");

    const hashedPassword = await this.hashPassword(password);

    const newUser = new User({
      name: name.trim(),
      email: email.toLowerCase(),
      password: hashedPassword,
      role,
    });

    return newUser.save();
  },

  /** ────────────────────────────────
   *   Token & Session
   *  ──────────────────────────────── */
  async issueToken(userId: string, sessionId: string, res: Response) {
    return generateToken(userId, res, { sessionId });
  },

  async validateSession(token: string) {
    const decoded = verifyToken(token);
    if (!decoded || typeof decoded === "string") return null;

    const { userId, sessionId } = decoded as JwtPayload & { sessionId: string };
    if (!userId || !sessionId) return null;

    const session = await Session.findOne({ userId, sessionId });
    if (!session) return null; // => đã logout hoặc token hết hạn

    const user = await User.findById(userId);
    if (!user) return null;

    // update last active time
    session.lastActive = new Date();
    await session.save();

    return user;
  },

  /** ────────────────────────────────
   *   Logging
   *  ──────────────────────────────── */
  async logSuccess(userId: string, email: string, req: Request) {
    await LoginLog.create({
      userId,
      email,
      status: "success",
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
  },

  async logFailure(
    email: string,
    reason: string,
    req: Request,
    userId?: string
  ) {
    await LoginLog.create({
      userId,
      email,
      status: "failed",
      failureReason: reason,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });
  },

  /** ────────────────────────────────
   *   Authentication
   *  ──────────────────────────────── */
  async loginWithEmail(
    email: string,
    password: string,
    req: Request,
    res: Response
  ) {
    const user = await this.findUserByEmail(email);
    if (!user) {
      await this.logFailure(email, "User not found", req);
      throw new Error("Account does not exist");
    }

    if (user.isActive === false) {
      await this.logFailure(
        email,
        "Account deactivated",
        req,
        String(user._id)
      );
      throw new Error(
        "Your account has been deactivated. Please contact the administrator."
      );
    }

    if (!user.password) {
      await this.logFailure(
        email,
        "No local password (OAuth account)",
        req,
        String(user._id)
      );
      throw new Error(
        "This account was created with social login. Please sign in with Google."
      );
    }

    const isValid = await this.verifyPassword(password, user.password);
    if (!isValid) {
      await this.logFailure(email, "Invalid password", req, String(user._id));
      throw new Error("Incorrect email or password");
    }

    // Check existing active session
    const activeSessions = await Session.countDocuments({ userId: user._id });
    const maxAllowed = AUTH_CONFIG.MAX_SESSIONS[user.role] ?? 1;

    if (activeSessions >= maxAllowed) {
      throw new Error(
        `This account already has ${maxAllowed} active session(s).`
      );
    }

    // Create new session
    const sessionId = randomUUID();
    const expiresAt = new Date(
      Date.now() + AUTH_CONFIG.SESSION_EXPIRATION_HOURS * 60 * 60 * 1000
    );
    await Session.create({
      userId: user._id,
      sessionId,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
      expiresAt,
    });

    const token = await this.issueToken(String(user._id), sessionId, res);
    await this.logSuccess(String(user._id), user.email, req);

    user.lastLoginAt = new Date();
    await user.save();

    return {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token,
    };
  },

  /** ────────────────────────────────
   *   Logout
   *  ──────────────────────────────── */
  async logout(req: Request, res: Response) {
    const token = req.cookies?.jwt ?? req.headers.authorization?.split(" ")[1];
    if (!token) throw new Error("No token provided");

    const decoded = verifyToken(token);
    if (!decoded || typeof decoded === "string")
      throw new Error("Invalid token");

    const { userId, sessionId } = decoded as {
      userId: string;
      sessionId: string;
    };

    await Session.deleteOne({ userId, sessionId });
    res.clearCookie("jwt");

    const user = await User.findById(userId);
    if (user) {
      await LoginLog.create({
        userId,
        email: user.email,
        status: "success",
        failureReason: "User logout",
      });
    }

    return { message: "Logout successful" };
  },
};
