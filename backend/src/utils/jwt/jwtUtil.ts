import jwt from "jsonwebtoken";
import type { Response } from "express";
import { ENV } from "../../configs/env";

const JWT_SECRET = process.env.JWT_SECRET || "your_secret";
const JWT_EXPIRES_IN = "7d";
const isProd = ENV.NODE_ENV === "production";

export const generateToken = (
  userId: string,
  res?: Response,
  payload: Record<string, any> = {}
): string => {
  const token = jwt.sign({ userId, ...payload }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });

  if (res) {
    res.cookie("jwt", token, {
      maxAge: 7 * 24 * 60 * 60 * 1000,
      httpOnly: true,
      sameSite: isProd ? "none" : "lax",
      secure: isProd,
    });
  }

  return token;
};

export const verifyToken = (token: string) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
};
