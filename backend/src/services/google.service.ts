import { ENV } from "../configs/env";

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

export async function getGoogleUserInfo(access_token: string): Promise<GoogleUserInfo> {
  const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${access_token}` },
  });
  if (!res.ok) throw new Error(`Google userinfo error: ${res.status}`);
  return (await res.json()) as GoogleUserInfo;
}

export async function verifyGoogleIdToken(idToken: string): Promise<GoogleIdTokenPayload> {
  // Lightweight verification suitable for testing environments
  // Uses Google's tokeninfo endpoint to validate signature, expiry, and audience
  const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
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

// Provide a default export for compatibility with different module systems
export default {
  getGoogleTokens,
  getGoogleUserInfo,
  verifyGoogleIdToken,
};
