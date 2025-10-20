import express from "express";
import type { Request, Response } from "express";
import { getGoogleTokens, getGoogleUserInfo } from "../services/google.service";

const router = express.Router();

router.get("/google/callback", async (req: Request, res: Response) => {
  const code = req.query.code as string;
  if (!code) {
    return res.status(400).json({ error: "Missing authorization code" });
  }

  try {
    const tokenData = await getGoogleTokens(code);
    const userInfo = await getGoogleUserInfo(tokenData.access_token);

    res.json({
      message: "✅ Google login successful",
      userInfo,
    });
  } catch (err: any) {
    console.error("🚨 Google OAuth Error:", err);
    res.status(500).json({
      error: "Google authentication failed",
      detail: err.message || "Internal Server Error",
    });
  }
});

export default router;
