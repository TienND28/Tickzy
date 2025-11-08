import type { Request, Response } from "express";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { ENV } from "../../configs/env";
import * as GoogleService from "../../services/google.service";
import { User } from "../../models/user.model";
import { Session } from "../../models/session.model";
import { AUTH_CONFIG } from "../../configs/auth.config";
import { AuthService } from "../../services/auth.service";
import { sendVerificationEmail } from "../../email/handlers/smtp.handler";

export async function googleStart(_req: Request, res: Response) {
  const state = crypto.randomBytes(32).toString("hex");

  res.cookie("oauth_state", state, {
    httpOnly: true,
    secure: ENV.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 10 * 60 * 1000,
  });

  const params = new URLSearchParams({
    client_id: ENV.GOOGLE_CLIENT_ID,
    redirect_uri: ENV.GOOGLE_REDIRECT_URI,
    response_type: "code",
    scope: "openid email profile",
    state,
    access_type: "offline",
    prompt: "consent",
  });

  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  res.redirect(authUrl);
}

export async function googleCallback(req: Request, res: Response) {
  const code = req.query.code as string;
  const state = req.query.state as string;
  const error = req.query.error as string;
  const errorDescription = req.query.error_description as string;
  const cookieState = req.cookies?.oauth_state as string;

  // Nếu provider trả về error (ví dụ: access_denied khi user từ chối)
  if (error) {
    // Log nhẹ để debug (không tiết lộ secret)
    console.warn("[GOOGLE OAUTH CANCEL]", { error, errorDescription });

    // Clear state cookie để tránh replay
    res.clearCookie("oauth_state");

    // Sử dụng URLSearchParams để đảm bảo encoding an toàn
    const params = new URLSearchParams({
      error,
      error_description: errorDescription || "",
    });

    return res.redirect(`${ENV.CLIENT_URL}/auth/google/error?${params.toString()}`);
  }

  if (!code) return res.status(400).json({ success: false, message: "Missing authorization code" });
  if (!state || !cookieState || state !== cookieState)
    return res.status(400).json({ success: false, message: "Invalid OAuth state" });

  try {
    const tokenData = await GoogleService.getGoogleTokens(code);

    let verified: any;
    if (tokenData.id_token) {
      verified = await GoogleService.verifyGoogleIdToken(tokenData.id_token);
    } else {
      const userInfo = await GoogleService.getGoogleUserInfo(tokenData.access_token);
      verified = {
        sub: userInfo.sub,
        email: userInfo.email,
        email_verified: userInfo.email_verified,
        name: userInfo.name,
        picture: userInfo.picture,
      };
    }

    res.clearCookie("oauth_state");

    // Tìm hoặc tạo user
    let user = await User.findOne({ email: verified.email });

    if (!user) {
      user = await User.create({
        email: verified.email,
        name: verified.name,
        avatar: verified.picture,
        googleId: verified.sub,
        isVerified: false, 
        isActive: true,
        role: "attendee",
      });

      console.log(`[GOOGLE REGISTER] New Google user created: ${user.email}`);

      // Gửi email xác thực
      const verifyToken = jwt.sign(
        { userId: user._id, purpose: "verify_email" },
        ENV.JWT_SECRET,
        { expiresIn: "24h" }
      );

      const verifyUrl = `${ENV.API_URL}/api/auth/verify-email?token=${verifyToken}`;
      await sendVerificationEmail(user.email, verifyUrl);

      return res.redirect(`${ENV.CLIENT_URL}/auth/google/pending?email=${user.email}`);
    }

    // Nếu tài khoản chưa xác thực
    if (!user.isVerified) {
      console.log(`[GOOGLE LOGIN BLOCKED] User not verified: ${user.email}`);

      // Resend verification email nếu cần
      const verifyToken = jwt.sign(
        { userId: user._id, purpose: "verify_email" },
        ENV.JWT_SECRET,
        { expiresIn: "24h" }
      );
      const verifyUrl = `${ENV.API_URL}/api/auth/verify-email?token=${verifyToken}`;
      await sendVerificationEmail(user.email, verifyUrl);

      return res.redirect(`${ENV.CLIENT_URL}/auth/google/pending?email=${user.email}`);
    }

    // Nếu bị vô hiệu hóa
    if (!user.isActive) {
      console.warn(`[GOOGLE LOGIN BLOCKED] Deactivated user: ${user.email}`);
      return res.redirect(`${ENV.CLIENT_URL}/auth/google/blocked`);
    }

    // Nếu hợp lệ → tạo session và JWT
    const sessionId = crypto.randomUUID();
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

    const token = await AuthService.issueToken(String(user._id), sessionId, res);

    const userData = {
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar,
    };

    const encodedUserData = encodeURIComponent(JSON.stringify(userData));

    // Redirect về FE (đăng nhập thành công)
    return res.redirect(
      `${ENV.CLIENT_URL}/auth/google/callback?token=${token}&user=${encodedUserData}`
    );
  } catch (err: any) {
    console.error("[GOOGLE CALLBACK ERROR]", err);
    res.clearCookie("oauth_state");
    return res.status(500).json({
      success: false,
      message: "Google authentication failed",
      detail: err.message || "Internal server error",
    });
  }
}
