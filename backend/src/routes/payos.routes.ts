import { Router } from "express";
import { protectRoute } from "../middlewares/protectRoute";
import {
    createPaymentIntent,
    verifyOrderPayment,
    cancelOrderPayment,
} from "../controllers/payment/payos.controller";

export const payosRoutes = Router();

payosRoutes.post("/intents", protectRoute, createPaymentIntent);
payosRoutes.post("/verify-order", verifyOrderPayment);
payosRoutes.post("/cancel-order", cancelOrderPayment);
