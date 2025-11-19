import type { Request, Response } from "express";
import { createPayOSPaymentIntent, verifyWebhook } from "../../services/payos.service";
import { PaymentLog } from "../../models/payment-log.model";
import { WalletService } from "../../services/wallet.service";
import { Event } from "../../models/event.model";
import { Order } from "../../models/order.model";
import { Transaction } from "../../models/transaction.model";
import mongoose from "mongoose";

export async function createPaymentIntent(req: Request, res: Response) {
    try {
        const { orderCode, amount, description, buyerName, buyerEmail, buyerPhone, metadata } = req.body;
        const userId = (req as any).user?._id?.toString();
        if (!orderCode || !amount || !description) {
            return res.status(400).json({
                message: "Missing required fields",
                required: ["orderCode", "amount", "description"]
            });
        }
        const amt = Number(amount);
        if (!amt || amt <= 0 || isNaN(amt)) {
            return res.status(400).json({ message: "Invalid amount" });
        }
        const MAX_AMOUNT = 100000000;
        const MIN_AMOUNT = 10000;
        if (amt > MAX_AMOUNT || amt < MIN_AMOUNT) {
            return res.status(400).json({
                message: `Amount must be between ${MIN_AMOUNT} - ${MAX_AMOUNT} VND`
            });
        }
        const meta = { ...metadata };
        if (userId) meta.userId = userId;
        const data = await createPayOSPaymentIntent({
            orderCode, amount: amt, description, buyerName, buyerEmail, buyerPhone, metadata: meta
        });
        console.log(`[createPaymentIntent] Created payment intent: ${orderCode}, amount: ${amt}`);
        return res.status(201).json({ success: true, data });
    } catch (error: any) {
        console.error("[createPaymentIntent]", error);
        return res.status(500).json({
            message: error.message || "Failed to create payment intent",
            code: "PAYMENT_INTENT_FAILED"
        });
    }
}

export async function verifyOrderPayment(req: Request, res: Response) {
    try {
        const { orderCode } = req.body;
        if (!orderCode) return res.status(400).json({ message: "orderCode required" });
        const order = await Order.findOne({ paymentOrderCode: { $regex: orderCode.toString() } });
        if (!order) return res.status(404).json({ success: false, message: "Order not found" });
        if (order.status !== "PAID") {
            order.status = "PAID";
            await order.save();
        }
        return res.status(200).json({
            success: true,
            data: { status: "PAID", orderCode, message: "Payment successful" }
        });
    } catch (error: any) {
        console.error("[verifyOrderPayment]", error);
        return res.status(500).json({ message: error.message });
    }
}

export async function verifyWalletDeposit(req: Request, res: Response) {
    try {
        const { orderCode, amount: requestAmount } = req.body;
        const userId = (req as any).user?._id?.toString();
        if (!orderCode || !userId) {
            return res.status(400).json({ message: "Missing required fields" });
        }
        const paymentLog = await PaymentLog.findOne({ orderCode }).lean();
        if (paymentLog?.status === "PAID") {
            console.log(`[verifyWalletDeposit] Already processed: ${orderCode}`);
            return res.status(200).json({
                success: true,
                data: { status: "PAID", orderCode, amount: paymentLog.amount, message: "Deposit successful" }
            });
        }
        const amount = Number(requestAmount);
        if (!amount || amount <= 0 || isNaN(amount)) {
            return res.status(400).json({ message: "Invalid amount" });
        }
        const MAX_DEPOSIT = 100000000;
        const MIN_DEPOSIT = 10000;
        if (amount > MAX_DEPOSIT) {
            return res.status(400).json({ message: `Amount exceeds maximum ${MAX_DEPOSIT} VND` });
        }
        if (amount < MIN_DEPOSIT) {
            return res.status(400).json({ message: `Amount below minimum ${MIN_DEPOSIT} VND` });
        }
        let wallet = await WalletService.getWalletByUserId(new mongoose.Types.ObjectId(userId));
        if (!wallet) {
            console.log(`[verifyWalletDeposit] Creating wallet for user ${userId}`);
            wallet = await WalletService.createWallet(new mongoose.Types.ObjectId(userId), 0, 'VND');
        }
        try {
            await WalletService.updateBalance(new mongoose.Types.ObjectId(userId), amount);
        } catch (balanceError: any) {
            console.error(`[verifyWalletDeposit] Balance update failed:`, balanceError);
            throw new Error("Failed to update wallet balance");
        }
        try {
            await Transaction.create({
                toWallet: wallet._id,
                type: 'deposit',
                amount,
                currency: 'VND',
                status: 'completed',
                description: `Nạp tiền vào ví qua PayOS - Order: ${orderCode}`,
                paymentReference: orderCode,
                completedAt: new Date()
            });
        } catch (txError: any) {
            console.error(`[verifyWalletDeposit] Transaction creation failed:`, txError);
            await WalletService.updateBalance(new mongoose.Types.ObjectId(userId), -amount);
            throw new Error("Failed to create transaction record");
        }
        try {
            await PaymentLog.create({
                orderCode, kind: 'DEPOSIT', refId: userId, amount, status: 'PAID',
                raw: { manualVerify: true, timestamp: new Date() }
            });
        } catch (logError: any) {
            console.error(`[verifyWalletDeposit] PaymentLog creation failed:`, logError);
        }
        console.log(`[verifyWalletDeposit] Successfully deposited ${amount} VND for user ${userId}`);
        return res.status(200).json({
            success: true,
            data: { status: "PAID", orderCode, amount, message: "Deposit successful" }
        });
    } catch (error: any) {
        console.error("[verifyWalletDeposit]", error);
        return res.status(500).json({
            message: error.message || "Internal server error",
            code: "DEPOSIT_FAILED"
        });
    }
}

export async function cancelOrderPayment(req: Request, res: Response) {
    try {
        const { orderCode } = req.body;
        if (!orderCode) return res.status(400).json({ message: "orderCode required" });
        const order = await Order.findOne({ paymentOrderCode: { $regex: orderCode.toString() } });
        if (!order) return res.status(404).json({ success: false, message: "Order not found" });
        order.status = "CANCELLED";
        await order.save();
        return res.status(200).json({
            success: true,
            message: "Order cancelled",
            data: { orderId: order._id, status: order.status }
        });
    } catch (error: any) {
        console.error("[cancelOrderPayment]", error);
        return res.status(500).json({ message: error.message });
    }
}

export async function payOSWebhook(req: Request, res: Response) {
    try {
        const raw = (req as any).rawBody as string;
        const sig = (req.headers["x-signature"] as string) || "";
        if (!verifyWebhook(raw, sig)) {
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
        const existed = await PaymentLog.findOne({ orderCode }).lean();
        if (existed) {
            console.log(`[payOSWebhook] Already processed: ${orderCode}`);
            return res.status(200).json({ success: true });
        }
        const refId = String(metadata.eventId || metadata.orderId || metadata.userId || "");
        const amt = Number(amount || 0);
        if (status === "PAID") {
            try {
                if (kind === "DEPOSIT") {
                    if (!refId) return res.status(400).send("MISSING_USER_ID");
                    let wallet = await WalletService.getWalletByUserId(new mongoose.Types.ObjectId(refId));
                    if (!wallet) {
                        wallet = await WalletService.createWallet(new mongoose.Types.ObjectId(refId));
                    }
                    await WalletService.deposit(new mongoose.Types.ObjectId(refId), amt, `Nạp tiền vào ví - ${orderCode}`);
                    console.log(`[payOSWebhook] Deposited ${amt} VND for user ${refId}`);
                }
                if (kind === "LISTING") {
                    if (!refId) return res.status(400).send("MISSING_EVENT_ID");
                    await Event.findByIdAndUpdate(refId, { isPublished: true });
                    console.log(`[payOSWebhook] Published event ${refId}`);
                }
                if (kind === "ORDER") {
                    if (!refId) return res.status(400).send("MISSING_ORDER_ID");
                    await Order.findByIdAndUpdate(refId, { status: "PAID" });
                    const order = await Order.findById(refId);
                    if (order) {
                        await Event.findByIdAndUpdate(order.eventId, {
                            $inc: { "ticketTypes.quantity": -order.quantity }
                        });
                        console.log(`[payOSWebhook] Order ${refId} paid, updated ticket quantity`);
                    }
                }
                await PaymentLog.create({
                    orderCode, kind, refId, amount: amt, status,
                    raw: JSON.parse(raw)
                });
            } catch (processError: any) {
                console.error(`[payOSWebhook] Processing error for ${kind}:`, processError);
                await PaymentLog.create({
                    orderCode, kind, refId, amount: amt, status: 'ERROR',
                    raw: { error: processError.message, payload: JSON.parse(raw) }
                });
                return res.status(200).json({ success: false, error: processError.message });
            }
        } else {
            if (kind === "ORDER" && refId) {
                const failStatus = status === "CANCELLED" ? "CANCELLED" : "FAILED";
                await Order.findByIdAndUpdate(refId, { status: failStatus });
                console.log(`[payOSWebhook] Order ${refId} ${failStatus}`);
            }
            await PaymentLog.create({
                orderCode, kind, refId, amount: amt,
                status: String(status || "UNKNOWN"),
                raw: JSON.parse(raw)
            });
        }
        return res.status(200).json({ success: true });
    } catch (err: any) {
        console.error("[payOSWebhook] Critical error:", err);
        return res.status(200).json({ success: false, error: "Internal error" });
    }
}
