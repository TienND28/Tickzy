import { ENV } from "../configs/env";
import { UserService } from "./user.service";

export interface GoogleTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope: string;
  token_type: string;
  id_token?: string;
}

export interface GoogleUserInfo {
  sub: string;
  name: string;
  email: string;
  picture?: string;
  email_verified: boolean;
}

export interface GoogleIdTokenPayload {
  iss: string;
  aud: string;
  sub: string;
  email: string;
  email_verified: boolean;
  name?: string;
  picture?: string;
  iat: number;
  exp: number;
}

/** ────────────────────────────────
 *  Get Google OAuth tokens
 *  ──────────────────────────────── */
export async function getGoogleTokens(code: string): Promise<GoogleTokenResponse> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: ENV.GOOGLE_CLIENT_ID,
      client_secret: ENV.GOOGLE_CLIENT_SECRET,
      redirect_uri: ENV.GOOGLE_REDIRECT_URI,
      grant_type: "authorization_code",
    }),
  });

  if (!res.ok) throw new Error(`Google token error: ${res.status}`);
  return (await res.json()) as GoogleTokenResponse;
}

/** ────────────────────────────────
 *  Get Google user info (if no id_token)
 *  ──────────────────────────────── */
export async function getGoogleUserInfo(access_token: string): Promise<GoogleUserInfo> {
  const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${access_token}` },
  });
  if (!res.ok) throw new Error(`Google userinfo error: ${res.status}`);
  return (await res.json()) as GoogleUserInfo;
}

/** ────────────────────────────────
 *  Verify Google ID token
 *  ──────────────────────────────── */
export async function verifyGoogleIdToken(idToken: string): Promise<GoogleIdTokenPayload> {
  const res = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
  );

  if (!res.ok) throw new Error(`Google id_token verify error: ${res.status}`);
  const payload = (await res.json()) as GoogleIdTokenPayload & { aud: string };

  if (payload.aud !== ENV.GOOGLE_CLIENT_ID) {
    throw new Error("Invalid id_token audience");
  }
  if (!payload.email_verified) {
    throw new Error("Google email is not verified");
  }

  const now = Math.floor(Date.now() / 1000);
  if (payload.exp && payload.exp < now) {
    throw new Error("id_token is expired");
  }

  return payload as GoogleIdTokenPayload;
}

/** ────────────────────────────────
 *  Handle Google login logic (create/update user)
 *  ──────────────────────────────── */
export async function handleGoogleLogin(googleUser: {
  sub: string;
  email: string;
  name?: string;
  avatar?: string;
}) {
  const existingUser = await UserService.getUserByEmail(googleUser.email);

  if (existingUser) {
    // Update existing Google-linked user
    existingUser.googleId = existingUser.googleId ?? googleUser.sub;
    existingUser.name = googleUser.name || existingUser.name;
    existingUser.avatar = googleUser.avatar || existingUser.avatar;
    await existingUser.save();
    return existingUser;
  }

  // Create a new Google user
  return await UserService.createUser({
    email: googleUser.email,
    name: googleUser.name || "",
    googleId: googleUser.sub,
    avatar: googleUser.avatar,
    role: "attendee",
    isVerified: true,
  });
}

/** ────────────────────────────────
 *  Default export (for compatibility)
 *  ──────────────────────────────── */
export default {
  getGoogleTokens,
  getGoogleUserInfo,
  verifyGoogleIdToken,
  handleGoogleLogin,
};
