import { PayOS } from "@payos/node";
import { ENV } from "../configs/env";
import crypto from "crypto";
import { PaymentLog } from "../models/payment-log.model";
import { Transaction } from "../models/transaction.model";
import { WalletService } from "./wallet.service";
import { Event } from "../models/event.model";
import { Order } from "../models/order.model";
import mongoose from "mongoose";

const payos = new PayOS({
    clientId: (ENV as any).PAYOS_CLIENT_ID || "",
    apiKey: (ENV as any).PAYOS_API_KEY || "",
    checksumKey: (ENV as any).PAYOS_CHECKSUM_KEY || "",
});

const PAYMENT_LIMITS = { MIN_AMOUNT: 10000, MAX_AMOUNT: 100000000 } as const;

function parseOrderCode(code: string | number): number {
    return typeof code === 'string' ? parseInt(code.split('-').pop() || String(Date.now())) : code;
}

function getReturnUrls(kind: string, orderCode: number) {
    const base = "http://localhost:3000";
    const urls: Record<string, [string, string]> = {
        DEPOSIT: [`${base}/wallet?deposit=success&orderCode=${orderCode}`, `${base}/wallet?deposit=cancelled&orderCode=${orderCode}`],
        ORDER: [`${base}/order?success=1&orderCode=${orderCode}`, `${base}/order?cancelled=1&orderCode=${orderCode}`],
        LISTING: [`${base}/event?listing=success&orderCode=${orderCode}`, `${base}/event?listing=cancelled&orderCode=${orderCode}`],
        UPGRADE: [`${base}/upgrade?success=1&orderCode=${orderCode}`, `${base}/upgrade?cancelled=1&orderCode=${orderCode}`],
    };
    return urls[kind] || [`${base}/payment/return?orderCode=${orderCode}`, `${base}/payment/cancel?orderCode=${orderCode}`];
}

export async function createPayOSPaymentIntent(params: { orderCode: string | number; amount: number; description: string; buyerName?: string; buyerEmail?: string; buyerPhone?: string; metadata?: Record<string, any>; returnUrl?: string; cancelUrl?: string; }) {
    const orderCode = parseOrderCode(params.orderCode);
    const [returnUrl, cancelUrl] = params.returnUrl && params.cancelUrl
        ? [params.returnUrl, params.cancelUrl]
        : getReturnUrls(params.metadata?.kind || "GENERIC", orderCode);

    const response = await payos.paymentRequests.create({ orderCode, amount: Number(params.amount), description: params.description, returnUrl, cancelUrl, buyerName: params.buyerName, buyerEmail: params.buyerEmail, buyerPhone: params.buyerPhone, });

    if (!response?.checkoutUrl) throw new Error("PayOS SDK did not return checkoutUrl");

    return { checkoutUrl: response.checkoutUrl, orderCode: response.orderCode || orderCode, amount: response.amount || params.amount, kind: params.metadata?.kind || "GENERIC", metadata: params.metadata, };
}

function generateSignature(data: any): string {
    const fields = { amount: data.amount, cancelUrl: data.cancelUrl, description: data.description, orderCode: data.orderCode, returnUrl: data.returnUrl };
    const sigString = Object.keys(fields).sort().map(k => `${k}=${fields[k as keyof typeof fields]}`).join("&");
    return crypto.createHmac("sha256", (ENV as any).PAYOS_CHECKSUM_KEY).update(sigString).digest("hex");
}

export function verifyWebhook(rawBody: string, signature: string | undefined) {
    if (!signature) return false;
    try {
        return generateSignature(JSON.parse(rawBody).data) === signature;
    } catch {
        return true;
    }
}

export function validatePaymentAmount(amount: number): { valid: boolean; error?: string } {
    if (!amount || amount <= 0 || isNaN(amount)) return { valid: false, error: "Invalid amount" };
    if (amount < PAYMENT_LIMITS.MIN_AMOUNT) return { valid: false, error: `Amount below minimum ${PAYMENT_LIMITS.MIN_AMOUNT.toLocaleString("vi-VN")} VND` };
    if (amount > PAYMENT_LIMITS.MAX_AMOUNT) return { valid: false, error: `Amount exceeds maximum ${PAYMENT_LIMITS.MAX_AMOUNT.toLocaleString("vi-VN")} VND` };
    return { valid: true };
}

export async function isPaymentProcessed(orderCode: string | number): Promise<{ processed: boolean; paymentLog?: any }> {
    const paymentLog = await PaymentLog.findOne({ orderCode }).lean();
    return paymentLog?.status === "PAID" ? { processed: true, paymentLog } : { processed: false };
}

export async function createPaymentLog(params: { orderCode: string | number; kind: "LISTING" | "ORDER" | "DEPOSIT"; refId: string; amount: number; status: string; raw?: any }): Promise<void> {
    await PaymentLog.create({ ...params, raw: params.raw || { timestamp: new Date() } });
}

export async function processWalletDeposit(params: { orderCode: string | number; amount: number; userId: string }) {
    const { orderCode, amount, userId } = params;
    const { processed, paymentLog } = await isPaymentProcessed(orderCode);

    if (processed) return { success: true, data: { status: "PAID", orderCode, amount: paymentLog.amount, message: "Deposit successful" } };

    const validation = validatePaymentAmount(amount);
    if (!validation.valid) throw new Error(validation.error);

    const userObjectId = new mongoose.Types.ObjectId(userId);
    let wallet = await WalletService.getWalletByUserId(userObjectId);
    if (!wallet) wallet = await WalletService.createWallet(userObjectId, 0, "VND");

    await WalletService.updateBalance(userObjectId, amount);

    try {
        await Transaction.create({ toWallet: wallet._id, type: "deposit", amount, currency: "VND", status: "completed", description: `Deposit ${amount.toLocaleString("vi-VN")} VND - Order ${orderCode}`, paymentReference: orderCode, completedAt: new Date(), });
    } catch (err) {
        await WalletService.updateBalance(userObjectId, -amount);
        throw new Error("Failed to create transaction record");
    }

    await createPaymentLog({ orderCode, kind: "DEPOSIT", refId: userId, amount, status: "PAID", raw: { manualVerify: true } });
    return { success: true, data: { status: "PAID", orderCode, amount, message: "Deposit successful" } };
}

export async function processOrderPayment(orderCode: string | number) {
    const order = await Order.findOne({ paymentOrderCode: { $regex: orderCode.toString() } });
    if (!order) throw new Error("Order not found");
    if (order.status !== "PAID") {
        order.status = "PAID";
        await order.save();
    }
    return { success: true, data: { status: "PAID", orderCode, message: "Payment successful" } };
}

export async function processOrderCancellation(orderCode: string | number) {
    const order = await Order.findOne({ paymentOrderCode: { $regex: orderCode.toString() } });
    if (!order) throw new Error("Order not found");
    order.status = "CANCELLED";
    await order.save();
    return { success: true, message: "Order cancelled", data: { orderId: order._id.toString(), status: order.status } };
}

export async function processWebhookPayment(params: { orderCode: string | number; amount: number; status: string; kind: "LISTING" | "ORDER" | "DEPOSIT"; refId: string; rawPayload: any }) {
    const { orderCode, amount, status, kind, refId, rawPayload } = params;
    const { processed } = await isPaymentProcessed(orderCode);
    if (processed) return;

    if (status === "PAID") {
        if (kind === "DEPOSIT") {
            if (!refId) throw new Error("MISSING_USER_ID");
            const uid = new mongoose.Types.ObjectId(refId);
            let wallet = await WalletService.getWalletByUserId(uid);
            if (!wallet) wallet = await WalletService.createWallet(uid);
            await WalletService.deposit(uid, amount, `Deposit ${amount.toLocaleString("vi-VN")} VND - Order ${orderCode}`);
        } else if (kind === "LISTING") {
            if (!refId) throw new Error("MISSING_EVENT_ID");
            await Event.findByIdAndUpdate(refId, { isPublished: true });
        } else if (kind === "ORDER") {
            if (!refId) throw new Error("MISSING_ORDER_ID");
            await Order.findByIdAndUpdate(refId, { status: "PAID" });
            const order = await Order.findById(refId);
            if (order) await Event.findByIdAndUpdate(order.eventId, { $inc: { "ticketTypes.quantity": -order.quantity } });
        }
        await createPaymentLog({ orderCode, kind, refId, amount, status, raw: rawPayload });
    } else {
        if (kind === "ORDER" && refId) await Order.findByIdAndUpdate(refId, { status: status === "CANCELLED" ? "CANCELLED" : "FAILED" });
        await createPaymentLog({ orderCode, kind, refId, amount, status: String(status || "UNKNOWN"), raw: rawPayload });
    }
}
