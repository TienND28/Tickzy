import express from "express";
import {
  sendVerificationEmail,
  verifyEmailLink,
} from "../controllers/email/email.controller";

const router = express.Router();

router.post("/send-verification", sendVerificationEmail);
// Support query parameter: /verify?token=...
router.get("/verify", verifyEmailLink);
// Support path parameter: /verify/:token
router.get("/verify/:token", verifyEmailLink);

export default router;
