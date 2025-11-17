import express from "express";
import { register, login, logout, getSessions } from "../controllers/auth/auth.controller";
import { googleStart, googleCallback } from "../controllers/auth/authGoogle.controller";
import { protectRoute } from '../middlewares/protectRoute';
import { verifyEmailLink } from "../controllers/email/email.controller";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);

// Google OAuth
router.get('/google/start', googleStart);
router.get('/google/callback', googleCallback);
router.get("verify-email", verifyEmailLink);

// Redirect verify-email từ /api/auth/verify-email?token=... sang /api/email/verify/:token
// Để tương thích với link verify email đã gửi
router.get('/verify-email', (req, res) => {
  const token = req.query.token as string;
  if (token) {
    // Redirect đến route verify đúng
    return res.redirect(`/api/email/verify/${token}`);
  }
  return res.status(400).json({
    status: false,
    message: "Missing verification token",
  });
});

//get,post, put, delete
router.get('/sessions', protectRoute, getSessions);

export default router;
