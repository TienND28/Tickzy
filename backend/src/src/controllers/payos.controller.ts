import type { Request, Response } from "express";
import { createPayOSLink, verifyWebhook } from "../services/payos.service";
import { ENV } from "../configs/env";
import { PaymentLog } from "../models/payment-log.model";

// ====== Import Event có sẵn của bạn ======
import { Event } from "../models/event.model";

/** A) Organizer thanh toán phí listing sau khi event đã được admin approve */
export async function createListingPayment(req: Request, res: Response) {
    const { eventId, amount } = req.body;
    const organizerId = (req as any).user?._id?.toString();

    if (!eventId) return res.status(400).json({ message: "eventId is required" });

    const listingFee = Number(amount ?? (ENV as any).LISTING_FEE ?? 0);
    if (!listingFee || listingFee <= 0) {
        return res.status(400).json({ message: "Invalid listing fee" });
    }

    // (Optional) kiểm tra event thuộc organizer & status='approved_waiting_payment'
    // const ev = await Event.findById(eventId);
    // if (!ev) return res.status(404).json({ message: "Event not found" });
    // if (ev.status !== "approved_waiting_payment") return res.status(400).json({ message: "Invalid event status" });

    const orderCode = `LIST-${eventId}-${Date.now()}`;
    const link = await createPayOSLink({
        orderCode,
        amount: listingFee,
        description: `Listing fee for event ${eventId}`,
        metadata: { kind: "LISTING", eventId, organizerId },
    });

    return res.status(201).json({ success: true, data: link });
}

/** B) Attendee mua vé: tạo link thanh toán cho order (chưa có model Order) */
export async function createOrderPayment(req: Request, res: Response) {
    const { orderId, amount, buyerName, buyerEmail, buyerPhone } = req.body;
    if (!orderId) return res.status(400).json({ message: "orderId is required" });

    const amt = Number(amount);
    if (!amt || amt <= 0) return res.status(400).json({ message: "Invalid amount" });

    const orderCode = `ORD-${orderId}-${Date.now()}`;
    const link = await createPayOSLink({
        orderCode,
        amount: amt,
        description: `Payment for order ${orderId}`,
        buyerName, buyerEmail, buyerPhone,
        metadata: { kind: "ORDER", orderId },
    });

    return res.status(201).json({ success: true, data: link });
}

/** C) Webhook: payOS gọi khi giao dịch đổi trạng thái */
export async function payOSWebhook(req: Request, res: Response) {
    try {
        const raw = (req as any).rawBody as string;
        const sig = (req.headers["x-signature"] as string) || "";

        const ok = verifyWebhook(raw, sig);
        if (!ok) return res.status(400).send("INVALID_SIGNATURE");

        let payload: any = {};
        try { payload = JSON.parse(raw || "{}"); } catch { payload = {}; }

        const { data = {}, metadata = {} } = payload;
        const { orderCode, amount, status } = data;
        const kind: "LISTING" | "ORDER" = metadata?.kind;

        if (!orderCode || !kind) return res.status(400).send("MISSING_FIELDS");

        // Idempotency
        const existed = await PaymentLog.findOne({ orderCode }).lean();
        if (existed) return res.status(200).json({ success: true, note: "already processed" });

        if (status === "PAID") {
            if (kind === "LISTING") {
                const eventId = String(metadata.eventId || "");
                if (!eventId) return res.status(400).send("MISSING_EVENT_ID");

                // ✅ Publish event khi thanh toán thành công
                await Event.findByIdAndUpdate(eventId, { status: "published" });

                await PaymentLog.create({
                    orderCode, kind, refId: eventId, amount: Number(amount || 0), status,
                    raw: payload,
                });
            }

            if (kind === "ORDER") {
                const orderId = String(metadata.orderId || "");
                if (!orderId) return res.status(400).send("MISSING_ORDER_ID");

                // ❗ Chưa có Order model: chỉ log kết quả thanh toán.
                // Sau này bạn có Order model, chỉ cần thêm:
                // await Order.findByIdAndUpdate(orderId, { status: "PAID" });

                await PaymentLog.create({
                    orderCode, kind, refId: orderId, amount: Number(amount || 0), status,
                    raw: payload,
                });
            }
        } else {
            // Thanh toán fail/hủy: log lại để theo dõi
            await PaymentLog.create({
                orderCode, kind,
                refId: String(metadata.eventId || metadata.orderId || ""),
                amount: Number(amount || 0),
                status: String(status || "UNKNOWN"),
                raw: payload,
            });
        }

        return res.status(200).json({ success: true });
    } catch (err) {
        console.error("[payOS][webhook][error]", err);
        return res.status(500).send("ERROR");
    }
}
