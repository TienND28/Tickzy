import express from "express";
import {
  googleCallback,
  googleStart,
} from "../controllers/auth/googleAuth.controller";
import { register, login, logout } from "../controllers/auth/auth.controller";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);

router.get("/google/start", googleStart);
router.get("/google/callback", googleCallback);
//get,post, put, delete
export default router;
