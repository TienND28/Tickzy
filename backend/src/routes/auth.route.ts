import express from "express";
import { register, login, logout, getSessions } from "../controllers/auth/auth.controller";
import { googleStart, googleCallback } from "../controllers/auth/authGoogle.controller";
import { protectRoute } from '../middlewares/protectRoute';

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);

// Google OAuth
router.get('/google/start', googleStart);
router.get('/google/callback', googleCallback);

//get,post, put, delete
router.get('/sessions', protectRoute, getSessions);

export default router;
