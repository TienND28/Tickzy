import jwt from "jsonwebtoken";
import { ENV } from "../configs/env";

export interface JWTPayload {
  userId: string;
  _id: string; // Alias for userId for convenience
  email: string;
  role: "admin" | "organizer" | "attendee";
  iat?: number;
  exp?: number;
}

export function generateToken(payload: Omit<JWTPayload, "iat" | "exp">): string {
  return jwt.sign(payload, ENV.JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): JWTPayload {
  return jwt.verify(token, ENV.JWT_SECRET) as JWTPayload;
}
