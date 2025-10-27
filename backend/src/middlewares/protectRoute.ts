import type { Request, Response, NextFunction } from "express";
import { verifyToken } from "../utils/jwt/jwtUtil";
import { User } from "../models/user.model";
import { Session } from "../models/session.model";

export const protectRoute = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const token =
      req.cookies?.jwt || req.headers.authorization?.replace("Bearer ", "");

    if (!token) {
      return res.status(401).json({
        status: "error",
        message: "Access denied. No token provided.",
      });
    }

    const decoded: any = verifyToken(token);
    if (!decoded || !decoded.userId || !decoded.sessionId) {
      return res.status(401).json({
        status: "error",
        message: "Invalid or expired token.",
      });
    }

    const session = await Session.findOne({
      userId: decoded.userId,
      sessionId: decoded.sessionId,
    });

    if (!session) {
      return res.status(401).json({
        status: "error",
        message: "Session has expired or user logged out.",
      });
    }

    const user = await User.findById(decoded.userId).select("-password");
    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found.",
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        status: "error",
        message: "Account has been deactivated. Contact admin.",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("protectRoute error:", error);
    return res.status(401).json({
      status: "error",
      message: "Access denied. Invalid token.",
    });
  }
};

export const requireAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      status: "error",
      message: "Access denied. Admin role required.",
    });
  }
  next();
};

