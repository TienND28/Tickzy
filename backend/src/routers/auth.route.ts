import express from "express";
import { login, logout } from "../controllers/auth/auth.controller.ts";

const router = express.Router();

router.post("/login", login);
router.post("/logout", logout);

export default router;
