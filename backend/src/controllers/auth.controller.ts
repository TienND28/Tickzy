import type { Request, Response } from "express";
import crypto from "crypto";
import { ENV } from "../configs/env";
import { getGoogleTokens, getGoogleUserInfo, verifyGoogleIdToken } from "../services/google.service";
import { generateToken } from "../services/jwt.service";
import { findOrCreateGoogleUser } from "../services/user.service";

export async function googleStart(_req: Request, res: Response) {
  // Generate CSRF protection state
  const state = crypto.randomBytes(32).toString('hex');

  // Store state in httpOnly cookie
  res.cookie('oauth_state', state, {
    httpOnly: true,
    secure: ENV.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 10 * 60 * 1000, // 10 minutes
  });

  // Build Google OAuth URL with state
  const params = new URLSearchParams({
    client_id: ENV.GOOGLE_CLIENT_ID,
    redirect_uri: ENV.GOOGLE_REDIRECT_URI,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    access_type: 'offline',
    prompt: 'consent',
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
    return res.status(400).json({ error: "Invalid OAuth state - possible CSRF attack" });
  }

  try {
    const tokenData = await getGoogleTokens(code);

    let verified: any;
    if (tokenData.id_token) {
      verified = await verifyGoogleIdToken(tokenData.id_token);
    } else {
      const userInfo = await getGoogleUserInfo(tokenData.access_token);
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
    res.clearCookie('oauth_state');
    console.log("Verified Google user:", verified);

    // Save or update user in database
    const user = await findOrCreateGoogleUser({
      sub: verified.sub,
      email: verified.email,
      name: verified.name,
      picture: verified.picture,
    });
    console.log("User after findOrCreateGoogleUser:", user);

    // Generate JWT token with actual database user ID
    const token = generateToken({
      userId: (user._id as string).toString(),
      _id: (user._id as string).toString(),
      email: user.email,
      role: user.role,
    });

    // Prepare user data for frontend
    const userData = {
      id: (user._id as string).toString(),
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      avatar: user.avatar,
    };

    // Encode user data for URL
    const encodedUserData = encodeURIComponent(JSON.stringify(userData));

    // Redirect to frontend callback with token and user data
    const redirectUrl = `${ENV.CLIENT_URL}/auth/google/callback?token=${token}&user=${encodedUserData}`;
    console.log('Redirecting to frontend callback URL:', redirectUrl, 'ENV.CLIENT_URL=', ENV.CLIENT_URL);
    res.redirect(redirectUrl);
  } catch (err: any) {
    console.error("Google OAuth Error:", err);
    res.status(500).json({
      error: "Google authentication failed",
      detail: err.message || "Internal Server Error",
    });
  }
}
