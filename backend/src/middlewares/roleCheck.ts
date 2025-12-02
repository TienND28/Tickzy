import type { Request, Response, NextFunction } from "express";
import { Membership } from "../models/membership.model";
import { Event } from "../models/event.model";
import mongoose from "mongoose";

/** ────────────────────────────────
 *   System-level role checks
 *  ──────────────────────────────── */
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

export const requireAdminOrOrganizer = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (req.user?.role === "admin" || req.user?.role === "organizer")
    return next();
  return res
    .status(403)
    .json({ message: "Access denied. Admin or organizer required." });
};

/** ────────────────────────────────
 *   Organization-level dynamic role check
 *  ──────────────────────────────── */
/**
 * requireOrgRole(["owner"]) → chỉ cho phép owner
 * requireOrgRole(["owner", "manager"]) → cho phép cả 2 role này
 * requireOrgRole() → mặc định chỉ owner
 */
export const requireOrgRole =
  (roles: ("owner" | "manager" | "readonly")[] = ["owner"]) =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (req.user?.role === "admin") return next();

      const orgId = req.params.id || req.body.organizationId;
      if (!orgId)
        return res
          .status(400)
          .json({ message: "Organization ID is required." });

      const userId = req.user?._id;
      if (!userId) return res.status(401).json({ message: "Unauthorized." });

      const membership = await Membership.findOne({
        organization: new mongoose.Types.ObjectId(String(orgId)),
        user: new mongoose.Types.ObjectId(String(userId)),
        status: "active",
      });

      if (!membership)
        return res
          .status(403)
          .json({ message: "You are not a member of this organization." });

      if (!roles.includes(membership.role))
        return res.status(403).json({
          message: `Access denied. Requires one of roles: ${roles.join(", ")}.`,
        });

      next();
    } catch (error) {
      console.error("requireOrgRole error:", error);
      return res.status(500).json({ message: "Internal server error." });
    }
  };

/** ────────────────────────────────
 *   Event-level role check
 *  ──────────────────────────────── */
/**
 * requireEventOrganizer - Chỉ cho phép admin hoặc organizer của event cụ thể
 * Admin có thể xem feedback của mọi event
 * Organizer chỉ có thể xem feedback của event mà họ tổ chức
 */
export const requireEventOrganizer = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized." });
    }

    // Admin có quyền truy cập tất cả
    if (req.user?.role === "admin") {
      return next();
    }

    // Kiểm tra xem user có phải organizer không
    if (req.user?.role !== "organizer") {
      return res.status(403).json({
        message: "Access denied. Admin or event organizer required.",
      });
    }

    // Lấy eventId từ params (có thể là :eventId hoặc :id tùy route)
    const eventId = req.params.eventId || req.params.id;
    if (!eventId) {
      return res.status(400).json({ message: "Event ID is required." });
    }

    // Kiểm tra event tồn tại và user có phải organizer không
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }

    // Kiểm tra xem user có phải organizer của event này không
    if (!event.organizerId || !event.organizerId.equals(new mongoose.Types.ObjectId(String(userId)))) {
      return res.status(403).json({
        message: "Access denied. You are not the organizer of this event.",
      });
    }

    next();
  } catch (error) {
    console.error("requireEventOrganizer error:", error);
    return res.status(500).json({ message: "Internal server error." });
  }
};
