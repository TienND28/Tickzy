import express from "express";
import { authenticateToken } from "../middleware/auth.middleware";

const router = express.Router();

// Protected route that requires JWT authentication
router.get("/profile", authenticateToken, (req, res) => {
  res.json({
    message: "Access granted to protected route",
    user: req.user,
    timestamp: new Date().toISOString(),
  });
});

// Another protected route example
router.get("/dashboard", authenticateToken, (req, res) => {
  res.json({
    message: "Welcome to dashboard",
    user: {
      userId: req.user?.userId,
      email: req.user?.email,
    },
    data: {
      events: [],
      notifications: [],
    },
  });
});

export default router;
