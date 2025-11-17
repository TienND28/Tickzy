import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export function authRequired(req: Request, res: Response, next: NextFunction) {
    try {
        const auth = req.headers.authorization || "";
        const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
        if (!token) return res.status(401).json({ message: "Unauthorized" });

        const secret = process.env.JWT_SECRET || process.env.ACCESS_TOKEN_SECRET;
        if (!secret) return res.status(500).json({ message: "JWT secret missing" });

        const payload = jwt.verify(token, secret) as any;
        (req as any).user = {
            _id: payload.sub || payload.userId || payload._id,
            role: payload.role,
            email: payload.email,
        };
        next();
    } catch {
        return res.status(401).json({ message: "Unauthorized" });
    }
}
