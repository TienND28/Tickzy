import express from "express";
import { sendVerificationEmail, verifyEmailLink } from "../controllers/email/email.controller";

const router = express.Router();

router.post("/send-verification", sendVerificationEmail);
router.get("/verify/:token", verifyEmailLink);

export default router;
