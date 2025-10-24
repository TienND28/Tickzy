import type { Request, Response, NextFunction } from "express";
import { AuthService } from "../services/auth.service";

export const protectRoute = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies?.jwt || req.headers.authorization?.replace("Bearer ", "");
    
    if (!token) {
      return res.status(401).json({
        status: "error",
        message: "Access denied. No token provided.",
      });
    }

    const user = await AuthService.validateSession(token);
    if (!user) {
      return res.status(401).json({
        status: "error",
        message: "Invalid or expired token.",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      status: "error",
      message: "Access denied. Invalid token.",
    });
  }
};

export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      status: "error",
      message: "Access denied. Admin role required.",
    });
  }
  next();
};


