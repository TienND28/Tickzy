// payos.routes.ts

import { Router } from "express";
import { authRequired } from "../middlewares/auth.required";
import { createPaymentIntent, payOSWebhook, verifyOrderPayment, cancelOrderPayment, verifyWalletDeposit } from "../controllers/payment/payos.controller";

export const payosRoutes = Router();


// Dynamic: tạo payment intent cho mọi loại giao dịch
payosRoutes.post("/intents", authRequired, createPaymentIntent);

// Test endpoint (không cần auth) - XÓA SAU KHI TEST XONG
payosRoutes.post("/test-intents", createPaymentIntent);

// Verify payment status (có hoặc không có auth)
payosRoutes.post("/verify-order", verifyOrderPayment);

// Verify wallet deposit (cần auth)
payosRoutes.post("/verify-deposit", authRequired, verifyWalletDeposit);

// Test verify deposit (không cần auth) - XÓA SAU KHI TEST XONG
payosRoutes.post("/test-verify-deposit", verifyWalletDeposit);

// Cancel order payment
payosRoutes.post("/cancel-order", cancelOrderPayment);

// Webhook từ PayOS (không cần authRequired)
payosRoutes.post("/webhook", payOSWebhook);
