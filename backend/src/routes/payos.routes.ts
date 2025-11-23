import { Router } from "express";
import express from "express";
import { protectRoute } from "../middlewares/protectRoute";
import {
    createPaymentIntent,
    verifyOrderPayment,
    cancelOrderPayment,
    payOSWebhook,
} from "../controllers/payment/payos.controller";

export const payosRoutes = Router();

// Webhook MUST come BEFORE express.json() - need raw body
payosRoutes.post(
    "/webhook",
    express.raw({ type: "*/*" }),
    (req, _res, next) => {
        if (Buffer.isBuffer((req as any).body)) {
            (req as any).rawBody = (req as any).body.toString("utf8");
        } else if (typeof (req as any).body === "string") {
            (req as any).rawBody = (req as any).body;
        } else {
            (req as any).rawBody = "";
        }
        next();
    },
    payOSWebhook
);

// Other routes
payosRoutes.post("/intents", protectRoute, createPaymentIntent);
payosRoutes.post("/verify-order", verifyOrderPayment);
payosRoutes.post("/cancel-order", cancelOrderPayment);
