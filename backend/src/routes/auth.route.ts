import express from "express";
import { googleCallback } from "../controllers/auth.controller";

const router = express.Router();

router.get("/google/callback", googleCallback);

export default router;
