import { PayOS } from "@payos/node";
import { ENV } from "../configs/env";
import crypto from "crypto";
import { WalletService } from "./wallet.service";
import { Event } from "../models/event.model";
import { Order } from "../models/order.model";
import { TransactionService } from "./transaction.service";
import { RevenueTrackingService } from "./event-revenue";
import { Types } from "mongoose";



const payos = new PayOS({
    clientId: ENV.PAYOS_CLIENT_ID,
    apiKey: ENV.PAYOS_API_KEY,
    checksumKey: ENV.PAYOS_CHECKSUM_KEY,
});

const PAYMENT_LIMITS = { MIN_AMOUNT: 10000, MAX_AMOUNT: 100000000 };

export async function createPayOSPaymentIntent(params: {
    orderCode: string | number;
    amount: number;
    description: string;
    userId: string;
    metadata?: Record<string, any>;
}) {
    const orderCode = typeof params.orderCode === 'number' ? params.orderCode : parseInt(`${Date.now()}`.slice(-9));

    const { User } = await import("../models/user.model");
    const user = await User.findById(params.userId).select("name email phone");

    const response = await payos.paymentRequests.create({
        orderCode,
        amount: params.amount,
        description: params.description,
        returnUrl: ENV.CLIENT_URL,
        cancelUrl: ENV.CLIENT_URL,
        buyerName: user?.name || "Guest",
        buyerEmail: user?.email || "",
        buyerPhone: user?.phone || "",
    });

    if (!response?.checkoutUrl) throw new Error("Failed to create payment link");

    return {
        checkoutUrl: response.checkoutUrl,
        orderCode: response.orderCode,
        amount: response.amount,
    };
}

export function validatePaymentAmount(amount: number): { valid: boolean; error?: string } {
    if (!amount || amount <= 0) return { valid: false, error: "Invalid amount" };
    if (amount < PAYMENT_LIMITS.MIN_AMOUNT) return { valid: false, error: `Minimum amount: ${PAYMENT_LIMITS.MIN_AMOUNT} VND` };
    if (amount > PAYMENT_LIMITS.MAX_AMOUNT) return { valid: false, error: `Maximum amount: ${PAYMENT_LIMITS.MAX_AMOUNT} VND` };
    return { valid: true };
}

export function verifyWebhook(rawBody: string, signature: string | undefined): boolean {
    if (!signature) return false;
    try {
        const data = JSON.parse(rawBody).data;
        const sigString = `amount=${data.amount}&description=${data.description}&orderCode=${data.orderCode}`;
        const validSignature = crypto.createHmac("sha256", ENV.PAYOS_CHECKSUM_KEY).update(sigString).digest("hex");
        return validSignature === signature;
    } catch {
        return false;
    }
}

export async function processWebhookPayment(params: {
    orderCode: string | number;
    amount: number;
    status: string;
    kind: "LISTING" | "ORDER" | "DEPOSIT";
    refId: string;
    rawPayload: any;
}) {
    const { orderCode, status, kind, refId } = params;

    const existingTransaction = await TransactionService.findByPaymentReference(String(orderCode));
    if (existingTransaction?.status === "completed") {
        console.log(`Payment ${orderCode} already processed`);
        return;
    }

    if (status === "PAID") {
        if (kind === "DEPOSIT") {
            await WalletService.completeDeposit(String(orderCode));
        } else if (kind === "LISTING") {
            await Event.findByIdAndUpdate(refId, { isPublished: true });
        } else if (kind === "ORDER") {
            await Order.findByIdAndUpdate(refId, { status: "PAID" });
            const order = await Order.findById(refId).populate("eventId");
            if (order) {
                await Event.findByIdAndUpdate(order.eventId, { $inc: { "ticketTypes.quantity": -order.quantity } });

                // Ghi nhận doanh thu vào admin wallet và event revenue
                const event = order.eventId as any;
                if (event && event.organizerId && event.endTime) {
                    try {
                        await RevenueTrackingService.recordTicketSale(
                            new Types.ObjectId(event._id),
                            event.organizerId,
                            order.totalAmount,
                            order.quantity,
                            event.endTime
                        );
                    } catch (revenueError) {
                        console.error("Failed to record event revenue from PayOS:", revenueError);
                    }
                }

            }
        }
        console.log(`Completed ${kind} payment:`, orderCode);
    }
}
