import type { Request, Response } from "express";
import { getGoogleTokens, getGoogleUserInfo, verifyGoogleIdToken } from "../services/google.service";

export async function googleCallback(req: Request, res: Response) {
  const code = req.query.code as string;
  if (!code) {
    return res.status(400).json({ error: "Missing authorization code" });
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

    res.json({
      message: "Google login successful",
      user: {
        sub: verified.sub,
        email: verified.email,
        emailVerified: verified.email_verified,
        name: verified.name,
        picture: verified.picture,
      },
    });
  } catch (err: any) {
    console.error("Google OAuth Error:", err);
    res.status(500).json({
      error: "Google authentication failed",
      detail: err.message || "Internal Server Error",
    });
  }
}
