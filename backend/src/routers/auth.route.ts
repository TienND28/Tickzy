import express from "express";
import { login, logout, register } from "../controllers/auth/auth.controller.ts";
import { googleStart, googleCallback } from "../controllers/auth/authGoogle.controller";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);

// Google OAuth routes
router.get('/google/start', googleStart);
router.get('/google/callback', googleCallback);

export default router;
