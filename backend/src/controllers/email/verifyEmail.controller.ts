import jwt from "jsonwebtoken";
import type { Request, Response } from "express";
import { User } from "../../models/user.model";
import { ENV } from "../../configs/env";

/**
 * ────────────────────────────────
 *   Verify Email Controller
 * ────────────────────────────────
 */
export const verifyEmailLink = async (req: Request, res: Response) => {
  try {
    const token = req.query.token as string;

    if (!token) {
      return res.status(400).json({
        status: false,
        message: "Missing verification token",
      });
    }

    const decoded = jwt.verify(token, ENV.JWT_SECRET) as any;

    if (decoded.purpose !== "verify_email") {
      return res.status(400).json({
        status: false,
        message: "Invalid verification purpose",
      });
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(404).json({
        status: false,
        message: "User not found",
      });
    }

    if (user.isVerified) {
      return res.status(200).json({
        status: true,
        message: "Email is already verified",
      });
    }

    user.isVerified = true;
    await user.save();

    console.log(`[VERIFY] Email verified successfully for ${user.email}`);

    return res.status(200).json({
      status: true,
      message: "Email verified successfully",
    });
  } catch (err: any) {
    console.error("[VERIFY] Error verifying email:", err);
    return res.status(400).json({
      status: false,
      message: "Invalid or expired token",
    });
  }
};
