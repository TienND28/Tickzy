import type { Request, Response } from "express";
import { User } from "../../models/user.model";
import { EmailService } from "../../services/email.service";
import jwt from "jsonwebtoken";
import { ENV } from "../../configs/env";

/**
 * ────────────────────────────────
 *   Send Verification Email Controller
 * ────────────────────────────────
 */
export const sendVerificationEmail = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        status: false,
        message: "Email is required",
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        status: false,
        message: "User not found",
      });
    }

    if (user.isVerified) {
      return res.status(400).json({
        status: false,
        message: "Email is already verified",
      });
    }

    await EmailService.sendVerificationEmail(user);

    return res.status(200).json({
      status: true,
      message: "Verification email sent successfully",
    });
  } catch (error: any) {
    console.error("Error sending verification email:", error);
    return res.status(500).json({
      status: false,
      message: "Failed to send verification email",
      error: {
        code: "EMAIL_SEND_ERROR",
        details: [error.message || "Unexpected error occurred"],
      },
    });
  }
};

/**
 * ────────────────────────────────
 *   Verify Email Controller
 * ────────────────────────────────
 * Supports both path parameter (/verify/:token) and query parameter (/verify?token=...)
 */
export const verifyEmailLink = async (req: Request, res: Response) => {
  try {
    // Support both path parameter and query parameter
    const token = (req.params.token || req.query.token) as string;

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
