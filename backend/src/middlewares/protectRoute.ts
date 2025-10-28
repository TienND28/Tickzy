import type { Request, Response, NextFunction } from "express";
import { verifyToken } from "../utils/jwt/jwtUtil";
import { User } from "../models/user.model";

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
        status: false,
        message: "Access denied. No token provided.",
      });
    }

    const decoded: any = verifyToken(token);
    if (!decoded || !decoded.userId) {
      return res.status(401).json({
        status: false,
        message: "Invalid or expired token.",
      });
    }

    const user = await User.findById(decoded.userId).select("-password");
    if (!user) {
      return res
        .status(404)
        .json({ status: false, message: "User not found." });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        status: false,
        message: "Account has been deactivated. Contact admin.",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      status: false,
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
      status: false,
      message: "Access denied. Admin role required.",
    });
  }
  next();
};
