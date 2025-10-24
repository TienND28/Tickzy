import type { Request, Response } from "express";
import crypto from "crypto";
import { ENV } from "../../configs/env";
import * as GoogleService from "../../services/google.service";
import { User } from "../../models/user.model";
import { Session } from "../../models/session.model";
import { AUTH_CONFIG } from "../../configs/auth.config";
import { AuthService } from "../../services/auth.service";

export async function googleStart(_req: Request, res: Response) {
  // Generate CSRF protection state
  const state = crypto.randomBytes(32).toString("hex");

  // Store state in httpOnly cookie
  res.cookie("oauth_state", state, {
    httpOnly: true,
    secure: ENV.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 10 * 60 * 1000, // 10 minutes
  });

  // Build Google OAuth URL with state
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
  const cookieState = req.cookies?.oauth_state as string;

  if (!code) {
    return res.status(400).json({ error: "Missing authorization code" });
  }

  if (!state || !cookieState || state !== cookieState) {
    return res
      .status(400)
      .json({ error: "Invalid OAuth state - possible CSRF attack" });
  }

  try {
    const tokenData = await GoogleService.getGoogleTokens(code);

    let verified: any;
    if (tokenData.id_token) {
      verified = await GoogleService.verifyGoogleIdToken(tokenData.id_token);
    } else {
      const userInfo = await GoogleService.getGoogleUserInfo(
        tokenData.access_token
      );
      verified = {
        iss: "https://accounts.google.com",
        aud: "",
        sub: userInfo.sub,
        email: userInfo.email,
        email_verified: userInfo.email_verified,
        name: userInfo.name,
        picture: userInfo.picture,
        iat: 0,
        exp: 0,
      };
    }

    // Clear state cookie after successful use
    res.clearCookie("oauth_state");
    console.log("Verified Google user:", verified);

    // Save or update user in database (find by googleId or email)
    let user = await User.findOne({
      $or: [{ googleId: verified.sub }, { email: verified.email }],
    });
    if (user) {
      user.name = verified.name || user.name;
      user.avatar = verified.picture || user.avatar;
      if (!user.googleId) user.googleId = verified.sub;
      await user.save();
      console.log("Updated existing user:", user.email);

      if (user.isActive === false) {
        console.warn("Blocked Google login for deactivated user:", user.email);
        return res.redirect(`${ENV.CLIENT_URL}/auth/google/blocked`);
      }
    } else {
      user = new User({
        email: verified.email,
        name: verified.name,
        googleId: verified.sub,
        avatar: verified.picture,
        role: "attendee",
      });
      await user.save();
      console.log("Created new Google user:", user.email);
    }

    // Create a session similar to email login flow
    const activeSessions = await Session.countDocuments({ userId: user._id });
    const roleKey =
      (user.role as keyof typeof AUTH_CONFIG.MAX_SESSIONS) ?? "attendee";
    const maxAllowed = AUTH_CONFIG.MAX_SESSIONS[roleKey] ?? 1;

    if (activeSessions >= maxAllowed) {
      // Optionally, you could delete old sessions here or return an error
      console.warn("Active sessions exceed allowed for user:", user.email);
      // For now, proceed but do not create a new session
    }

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

    // Issue JWT and set cookie
    const token = await AuthService.issueToken(
      String(user._id),
      sessionId,
      res
    );

    // Prepare user data for frontend
    const userData = {
      id: (user._id as string).toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar,
    };

    // Encode user data for URL
    const encodedUserData = encodeURIComponent(JSON.stringify(userData));

    // Redirect to frontend callback with token and user data
    res.redirect(
      `${ENV.CLIENT_URL}/auth/google/callback?token=${token}&user=${encodedUserData}`
    );
  } catch (err: any) {
    console.error("Google OAuth Error:", err);
    // clear state cookie on error just in case
    try {
      res.clearCookie("oauth_state");
    } catch {}
    return res.status(500).json({
      error: "Google authentication failed",
      detail: err.message || "Internal Server Error",
    });
  }
}
