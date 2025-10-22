import express from "express";
import { googleStart, googleCallback } from "../controllers/auth.controller";

const router = express.Router();

router.get("/google/start", googleStart);
router.get("/google/callback", googleCallback);
//get,post, put, delete
export default router;
