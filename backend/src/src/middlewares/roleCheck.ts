import type { Request, Response, NextFunction } from "express";
import { Membership } from "../models/membership.model";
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
