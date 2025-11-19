// payos.routes.ts

import { Router } from "express";
import { authRequired } from "../middlewares/auth.required";
import { createListingPayment, createOrderPayment, payOSWebhook, verifyOrderPayment, cancelOrderPayment } from "../controllers/payos.controller";

export const payosRoutes = Router();

// Organizer: tạo link thanh toán listing fee
payosRoutes.post("/listing-intents", authRequired, createListingPayment);

// Attendee: tạo link thanh toán order
payosRoutes.post("/order-intents", authRequired, createOrderPayment);

// Verify payment status (có hoặc không có auth)
payosRoutes.post("/verify-order", verifyOrderPayment);

// Cancel order payment
payosRoutes.post("/cancel-order", cancelOrderPayment);

// Webhook từ PayOS (không cần authRequired)
payosRoutes.post("/webhook", payOSWebhook);
