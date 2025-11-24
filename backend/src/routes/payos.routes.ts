import { Router } from "express";
import express from "express";
import { payOSWebhook } from "../controllers/payment/payos.controller";
import { WalletService } from "../services/wallet.service";

export const payosWebhookRoutes = Router();

payosWebhookRoutes.post(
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

if (process.env.NODE_ENV !== 'production') {
    payosWebhookRoutes.post("/test-complete/:orderCode", async (req, res) => {
        try {
            const { orderCode } = req.params;
            console.log('[TEST] Manually completing deposit:', orderCode);
            const result = await WalletService.completeDeposit(orderCode);
            res.json({ success: true, message: 'Deposit completed manually (TEST MODE)', result });
        } catch (err: any) {
            console.error('[TEST] Error:', err.message);
            res.status(500).json({ success: false, error: err.message });
        }
    });
}
