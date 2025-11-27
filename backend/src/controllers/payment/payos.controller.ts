import type { Request, Response } from "express";
import { processWebhookPayment } from "../../services/payos.service";

export async function payOSWebhook(req: Request, res: Response) {
    try {
        const raw = (req as any).rawBody as string;
        console.log("Received webhook:", raw);

        const payload = JSON.parse(raw || "{}");
        const { code, success, data = {} } = payload;
        const { orderCode, amount, code: paymentCode, desc } = data;

        console.log("Payment info:", { orderCode, amount, code: paymentCode, desc });

        if (!orderCode) {
            console.log("Missing orderCode");
            return res.status(400).json({ success: false, message: "Missing orderCode" });
        }

        if (code !== "00" || !success || paymentCode !== "00") {
            console.log("Payment not successful:", { code, success, paymentCode });
            return res.status(400).json({ success: false, message: "Payment not successful" });
        }

        const { TransactionService } = await import("../../services/transaction.service");
        const transaction = await TransactionService.findByPaymentReference(String(orderCode));
        
        if (!transaction) {
            console.log("Transaction not found for orderCode:", orderCode);
            return res.status(404).json({ success: false, message: "Transaction not found" });
        }

        if (transaction.type !== "deposit") {
            console.log("Unsupported payment type:", transaction.type);
            return res.status(400).json({ success: false, message: "Unsupported payment type" });
        }

        console.log("Processing DEPOSIT for orderCode:", orderCode);
        await processWebhookPayment({
            orderCode,
            amount: Number(amount || 0),
            status: "PAID",
            kind: "DEPOSIT",
            refId: "",
            rawPayload: payload,
        });

        return res.status(200).json({ success: true });
    } catch (err: any) {
        console.error("Error:", err.message, err.stack);
        return res.status(500).json({ success: false, error: "Internal error" });
    }
}
