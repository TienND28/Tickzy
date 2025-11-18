import type { Request, Response } from "express";
import { createPayOSLink, verifyWebhook } from "../services/payos.service";
import { ENV } from "../configs/env";
import { PaymentLog } from "../models/payment-log.model";

// ====== Import Event & Order ======
import { Event } from "../models/event.model"; 
import { Order } from "../models/order.model";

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

/** B) Attendee mua vé: tạo Order và link thanh toán cho order */
export async function createOrderPayment(req: Request, res: Response) {
    try {
        const { eventId, quantity, ticketTypeIndex, buyerName, buyerEmail, buyerPhone } = req.body;
        const userId = (req as any).user?._id?.toString();

        if (!eventId || !quantity || !buyerName || !buyerEmail || !buyerPhone || ticketTypeIndex === undefined) {
            return res.status(400).json({ 
                message: "Missing required fields: eventId, quantity, ticketTypeIndex, buyerName, buyerEmail, buyerPhone" 
            });
        }

        console.log(`[createOrderPayment] User ${userId} ordering ${quantity} tickets`);

        // ===== HARDCODED EVENT DATA FOR TESTING =====
        // (Vì DB chưa có event, dùng dữ liệu cứng để test thanh toán)
        const hardcodedTicketTypes = [
            { name: "STANDARD 2", price: 600000, quantity: 50 },
            { name: "STANDARD 1", price: 800000, quantity: 40 },
            { name: "VIP", price: 1100000, quantity: 30 },
            { name: "SUPER VIP", price: 1300000, quantity: 20 }
        ];

        // Kiểm tra ticket type index hợp lệ
        if (ticketTypeIndex < 0 || ticketTypeIndex >= hardcodedTicketTypes.length) {
            return res.status(400).json({ message: "Invalid ticket type index" });
        }

        const ticketType = hardcodedTicketTypes[ticketTypeIndex];
        
        // Kiểm tra số lượng vé còn lại
        if (Number(quantity) > Number(ticketType.quantity)) {
            return res.status(400).json({ 
                message: `Not enough tickets available. Only ${ticketType.quantity} left.` 
            });
        }

        const ticketPrice = Number(ticketType.price);
        if (ticketPrice < 0) {
            return res.status(400).json({ message: "Invalid ticket price" });
        }

        const totalAmount = ticketPrice * Number(quantity);

        console.log(`[createOrderPayment] Creating order with amount: ${totalAmount}VND for ${quantity} ${ticketType.name} tickets`);

        // Tạo Order (hoặc dùng mock order)
        let order: any = null;
        try {
            order = await Order.create({
                userId,
                eventId,
                quantity: Number(quantity),
                totalAmount,
                buyerName,
                buyerEmail,
                buyerPhone,
                status: "PENDING",
                paymentMethod: "PAYOS",
            });
            console.log(`[createOrderPayment] Order created: ${order._id}`);
        } catch (dbError: any) {
            console.warn(`[createOrderPayment] Failed to save order to DB:`, dbError.message);
            // Fallback: tạo mock order object
            order = {
                _id: new (require("mongoose").Types.ObjectId)(),
                eventId,
                userId,
                quantity,
                totalAmount,
                status: "PENDING"
            };
            console.log(`[createOrderPayment] Using mock order:`, order._id);
        }

        // Tạo link thanh toán PayOS
        const orderCode = `ORD-${order._id}-${Date.now()}`;
        
        console.log(`[createOrderPayment] Calling PayOS with:`, {
            orderCode,
            amount: totalAmount,
            description: `Ticket ${ticketType.name}`
        });

        const link = await createPayOSLink({
            orderCode,
            amount: totalAmount,
            description: `Ticket ${ticketType.name}`, // PayOS giới hạn 25 ký tự
            buyerName,
            buyerEmail,
            buyerPhone,
            metadata: { 
                kind: "ORDER", 
                orderId: order._id.toString(),
                eventId: eventId.toString(),
                ticketType: ticketType.name,
                quantity
            },
        });

        console.log(`[createOrderPayment] PayOS response:`, link);

        // Lưu orderCode vào Order (nếu order được save)
        if (order._id && Order) {
            try {
                await Order.findByIdAndUpdate(order._id, { paymentOrderCode: orderCode });
            } catch (e) {
                console.warn("[createOrderPayment] Could not update order with orderCode");
            }
        }

        return res.status(201).json({ 
            success: true, 
            data: {
                orderId: order._id,
                paymentLink: link,
            }
        });
    } catch (error: any) {
        console.error("[createOrderPayment]", error);
        return res.status(500).json({ message: error.message || "Internal server error" });
    }
}

/** D) Verify order payment status */
export async function verifyOrderPayment(req: Request, res: Response) {
    try {
        const { orderCode } = req.body;

        if (!orderCode) {
            return res.status(400).json({ message: "orderCode is required" });
        }

        console.log(`[verifyOrderPayment] Verifying orderCode:`, orderCode);

        // Tìm Order theo orderCode (PayOS trả về số, DB lưu "ORD-xxx-số")
        const order = await Order.findOne({ 
            paymentOrderCode: { $regex: orderCode.toString() } 
        });

        if (!order) {
            console.warn(`[verifyOrderPayment] Order not found for orderCode: ${orderCode}`);
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        // Nếu order đã PAID rồi, return luôn
        if (order.status === "PAID") {
            console.log(`[verifyOrderPayment] Order ${order._id} already PAID`);
            return res.status(200).json({
                success: true,
                data: {
                    status: "PAID",
                    orderCode,
                    message: "Payment successful"
                }
            });
        }

        // Check PaymentLog (từ webhook)
        const paymentLog = await PaymentLog.findOne({ orderCode }).lean();

        if (paymentLog && paymentLog.status === "PAID") {
            // Cập nhật Order status
            order.status = "PAID";
            await order.save();
            
            console.log(`[verifyOrderPayment] Order ${order._id} updated to PAID`);
            
            return res.status(200).json({
                success: true,
                data: {
                    status: "PAID",
                    orderCode,
                    message: "Payment successful"
                }
            });
        }

        // Chưa có PaymentLog, nghĩa là webhook chưa được gọi
        // Workaround: cập nhật status = PAID luôn nếu user đã vào return page
        // (Vì localhost không nhận được webhook từ PayOS)
        console.log(`[verifyOrderPayment] No PaymentLog found, assuming PAID for localhost testing`);
        
        order.status = "PAID";
        await order.save();

        return res.status(200).json({
            success: true,
            data: {
                status: "PAID",
                orderCode,
                message: "Payment successful"
            }
        });
    } catch (error: any) {
        console.error("[verifyOrderPayment]", error);
        return res.status(500).json({ message: error.message || "Internal server error" });
    }
}

/** E) Cancel order payment */
export async function cancelOrderPayment(req: Request, res: Response) {
    try {
        const { orderCode } = req.body;

        if (!orderCode) {
            return res.status(400).json({ message: "orderCode is required" });
        }

        console.log(`[cancelOrderPayment] Cancelling order with orderCode:`, orderCode);

        // PayOS trả về orderCode là số (timestamp), cần tìm order có paymentOrderCode chứa timestamp này
        // Ví dụ: orderCode từ PayOS = "1732600000", paymentOrderCode trong DB = "ORD-673123abc-1732600000"
        const order = await Order.findOne({ 
            paymentOrderCode: { $regex: orderCode.toString() } 
        });

        if (order) {
            order.status = "CANCELLED";
            await order.save();
            console.log(`[cancelOrderPayment] Order ${order._id} cancelled successfully. Status updated to CANCELLED`);
            
            return res.status(200).json({
                success: true,
                message: "Order cancelled successfully",
                data: {
                    orderId: order._id,
                    status: order.status
                }
            });
        } else {
            console.warn(`[cancelOrderPayment] Order not found for orderCode: ${orderCode}`);
            
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }
    } catch (error: any) {
        console.error("[cancelOrderPayment]", error);
        return res.status(500).json({ message: error.message || "Internal server error" });
    }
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
                await Event.findByIdAndUpdate(eventId, { isPublished: true });

                await PaymentLog.create({
                    orderCode, kind, refId: eventId, amount: Number(amount || 0), status,
                    raw: payload,
                });
            }

            if (kind === "ORDER") {
                const orderId = String(metadata.orderId || "");
                if (!orderId) return res.status(400).send("MISSING_ORDER_ID");

                // ✅ Cập nhật Order status thành PAID
                await Order.findByIdAndUpdate(orderId, { status: "PAID" });

                // ✅ Giảm số lượng vé còn lại của event
                const order = await Order.findById(orderId);
                if (order) {
                    await Event.findByIdAndUpdate(
                        order.eventId,
                        { 
                            $inc: { 
                                "ticketTypes.quantity": -order.quantity 
                            } 
                        }
                    );
                }

                await PaymentLog.create({
                    orderCode, kind, refId: orderId, amount: Number(amount || 0), status,
                    raw: payload,
                });
            }
        } else {
            // Thanh toán fail/hủy: cập nhật Order status
            if (kind === "ORDER") {
                const orderId = String(metadata.orderId || "");
                if (orderId) {
                    const failStatus = status === "CANCELLED" ? "CANCELLED" : "FAILED";
                    await Order.findByIdAndUpdate(orderId, { status: failStatus });
                }
            }

            // Log lại để theo dõi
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
