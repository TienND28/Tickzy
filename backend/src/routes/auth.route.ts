import express from "express";
import { register, login, logout } from "../controllers/auth/auth.controller";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);

//get,post, put, delete
export default router;
