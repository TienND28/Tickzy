import express, { type Request, type Response } from "express";
import fetch from "node-fetch";
import { ENV } from "../configs/env"; // import biến môi trường

const router = express.Router();

const GOOGLE_CLIENT_ID = ENV.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = ENV.GOOGLE_CLIENT_SECRET;
const REDIRECT_URI = `${ENV.SERVER_URL}/api/auth/google/callback`;

interface GoogleTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope: string;
  token_type: string;
  id_token: string;
}

interface GoogleUserInfo {
  sub: string;
  name: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  email: string;
  email_verified: boolean;
  locale?: string;
}

router.get("/google/callback", async (req: Request, res: Response): Promise<void> => {
  const code = req.query.code as string;

  if (!code) {
    res.status(400).json({ error: "Missing authorization code" });
    return;
  }

  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = (await tokenResponse.json()) as unknown as GoogleTokenResponse;

    if (!tokenData.access_token) {
      res.status(400).json({ error: "Invalid token response from Google" });
      return;
    }

    const userResponse = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    const userInfo = (await userResponse.json()) as unknown as GoogleUserInfo;

    res.json({
      message: "Đăng nhập Google thành công",
      user: userInfo,
      token: tokenData,
    });
  } catch (err: any) {
    console.error("Google Login Error:", err);
    res.status(500).json({ error: err.message || "Internal server error" });
  }
});

export default router;
