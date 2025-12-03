import type { Request, Response } from "express";
import { User } from "../../models/user.model";
import { Session } from "../../models/session.model";
import { EmailService } from "../../services/email.service";
import { AuthService } from "../../services/auth.service";
import { AUTH_CONFIG } from "../../configs/auth.config";
import jwt from "jsonwebtoken";
import crypto from "crypto";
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

    // Kiểm tra xem có phải từ link verify email (có query param redirect) không
    // Nếu có, redirect về frontend với thông tin verify thành công
    // Nếu không, trả về JSON response (cho API call)
    const isFromEmailLink = req.headers.referer?.includes('verify-email') || 
                           req.query.redirect === 'true' ||
                           req.headers['user-agent']?.includes('Mozilla'); // Browser request
    
    if (isFromEmailLink) {
      // Kiểm tra xem user có googleId không (từ Google login)
      const isGoogleUser = user.googleId && user.googleId.length > 0;
      
      // Nếu là Google user, tự động login luôn (không cần chọn lại tài khoản)
      if (isGoogleUser && user.isActive) {
        console.log(`[VERIFY] Auto-login Google user after email verification: ${user.email}`);
        
        // Tạo session và token để tự động login
        const sessionId = crypto.randomUUID();
        const expiresAt = new Date(
          Date.now() + AUTH_CONFIG.SESSION_EXPIRATION_HOURS * 60 * 60 * 1000
        );

        await Session.create({
          userId: user._id,
          sessionId,
          ipAddress: req.ip || 'unknown',
          userAgent: req.headers["user-agent"] || 'unknown',
          expiresAt,
        });

        const authToken = await AuthService.issueToken(String(user._id), sessionId, res);

        if (authToken) {
          const userData = {
            id: user._id,
            email: user.email,
            name: user.name,
            role: user.role,
            avatar: user.avatar,
          };

          const encodedUserData = encodeURIComponent(JSON.stringify(userData));

          // Redirect về frontend với token và user info (giống như Google callback thành công)
          // Thêm flag để frontend biết đây là tab mới từ email verify
          return res.redirect(
            `${ENV.CLIENT_URL}/auth/google/callback?token=${authToken}&user=${encodedUserData}&from_email=true`
          );
        }
      }
      
      // Nếu không phải Google user hoặc không thể tạo token, redirect về verify page
      const sourceParam = isGoogleUser ? '&source=google' : '';
      return res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5173'}/verify-email?token=${token}&verified=true&email=${encodeURIComponent(user.email)}${sourceParam}`);
    }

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
