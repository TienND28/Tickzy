import type { Request, Response } from "express";
import {createPayOSPaymentIntent,verifyWebhook,validatePaymentAmount,processOrderPayment,processOrderCancellation,processWebhookPayment,createPaymentLog,} from "../../services/payos.service";

export async function createPaymentIntent(req: Request, res: Response) {
    try {
        const { orderCode, amount, description, buyerName, buyerEmail, buyerPhone, metadata } = req.body;
        const userId = (req as any).user?._id?.toString();

        if (!orderCode || !amount || !description) {
            return res.status(400).json({
                success: false,
                message: "Missing required fields",
                required: ["orderCode", "amount", "description"],
            });
        }

        const parsedAmount = Number(amount);
        const validation = validatePaymentAmount(parsedAmount);
        if (!validation.valid) {
            return res.status(400).json({ success: false, message: validation.error });
        }

        const meta = { ...metadata };
        if (userId) {
            meta.userId = userId;
        }

        const data = await createPayOSPaymentIntent({
            orderCode,amount: parsedAmount,description,buyerName,buyerEmail,buyerPhone,metadata: meta,});

        console.log(`[createPaymentIntent] Created: ${orderCode}, amount: ${parsedAmount}`);
        return res.status(201).json({ success: true, data });
    } catch (error: any) {
        console.error("[createPaymentIntent]", error);
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to create payment intent",
            code: "PAYMENT_INTENT_FAILED",
        });
    }
}

export async function verifyOrderPayment(req: Request, res: Response) {
    try {
        const { orderCode } = req.body;

        if (!orderCode) {
            return res.status(400).json({ success: false, message: "orderCode required" });
        }

        const result = await processOrderPayment(orderCode);
        return res.status(200).json(result);
    } catch (error: any) {
        console.error("[verifyOrderPayment]", error);

        if (error.message === "Order not found") {
            return res.status(404).json({ success: false, message: error.message });
        }

        return res.status(500).json({ success: false, message: error.message });
    }
}

export async function cancelOrderPayment(req: Request, res: Response) {
    try {
        const { orderCode } = req.body;

        if (!orderCode) {
            return res.status(400).json({ success: false, message: "orderCode required" });
        }

        const result = await processOrderCancellation(orderCode);
        return res.status(200).json(result);
    } catch (error: any) {
        console.error("[cancelOrderPayment]", error);

        if (error.message === "Order not found") {
            return res.status(404).json({ success: false, message: error.message });
        }

        return res.status(500).json({ success: false, message: error.message });
    }
}

export async function payOSWebhook(req: Request, res: Response) {
    try {
        const raw = (req as any).rawBody as string;
        const signature = (req.headers["x-signature"] as string) || "";

        if (!verifyWebhook(raw, signature)) {
            console.error("[payOSWebhook] Invalid signature");
            return res.status(400).send("INVALID_SIGNATURE");
        }

        const { data = {}, metadata = {} } = JSON.parse(raw || "{}");
        const { orderCode, amount, status } = data;
        const kind: "LISTING" | "ORDER" | "DEPOSIT" = metadata?.kind;

        if (!orderCode || !kind) {
            console.error("[payOSWebhook] Missing fields:", { orderCode, kind });
            return res.status(400).send("MISSING_FIELDS");
        }

        const refId = String(metadata.eventId || metadata.orderId || metadata.userId || "");
        const parsedAmount = Number(amount || 0);

        try {
            await processWebhookPayment({
                orderCode,amount: parsedAmount,status,kind,refId,rawPayload: JSON.parse(raw),});

            return res.status(200).json({ success: true });
        } catch (processError: any) {
            console.error(`[payOSWebhook] Processing error for ${kind}:`, processError);

            await createPaymentLog({
                orderCode,
                kind,
                refId,
                amount: parsedAmount,
                status: "ERROR",
                raw: { error: processError.message, payload: JSON.parse(raw) },
            });

            return res.status(200).json({ success: false, error: processError.message });
        }
    } catch (err: any) {
        console.error("[payOSWebhook] Critical error:", err);
        return res.status(200).json({ success: false, error: "Internal error" });
    }
}
