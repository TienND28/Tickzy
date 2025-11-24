import type { Request, Response } from "express";
import { verifyWebhook, processWebhookPayment } from "../../services/payos.service";

export async function payOSWebhook(req: Request, res: Response) {
    try {
        const raw = (req as any).rawBody as string;
        const signature = (req.headers["x-signature"] as string) || "";

        if (!verifyWebhook(raw, signature)) {
            console.error("[Webhook] Invalid signature");
            return res.status(400).send("INVALID_SIGNATURE");
        }

        const { data = {}, metadata = {} } = JSON.parse(raw || "{}");
        const { orderCode, amount, status } = data;
        const kind: "LISTING" | "ORDER" | "DEPOSIT" = metadata?.kind;

        if (!orderCode || !kind) {
            console.error("[Webhook] Missing required fields");
            return res.status(400).send("MISSING_FIELDS");
        }

        const refId = String(metadata.eventId || metadata.orderId || metadata.userId || "");

        await processWebhookPayment({
            orderCode,
            amount: Number(amount || 0),
            status,
            kind,
            refId,
            rawPayload: JSON.parse(raw),
        });

        return res.status(200).json({ success: true });
    } catch (err: any) {
        console.error("[Webhook] Error:", err.message);
        return res.status(200).json({ success: false, error: "Internal error" });
    }
}
