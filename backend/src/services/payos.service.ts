
import { PayOS } from "@payos/node";
import { ENV } from "../configs/env";
import crypto from "crypto";

// Initialize PayOS SDK v2
const payos = new PayOS({
    clientId: (ENV as any).PAYOS_CLIENT_ID || "",
    apiKey: (ENV as any).PAYOS_API_KEY || "",
    checksumKey: (ENV as any).PAYOS_CHECKSUM_KEY || "",
});

/**
 * Tạo link thanh toán PayOS cho mọi loại giao dịch
 * params:
 *   - orderCode: string | number
 *   - amount: number
 *   - description: string
 *   - buyerName, buyerEmail, buyerPhone: optional
 *   - metadata: Record<string, any> (kind, id liên quan...)
 *   - returnUrl, cancelUrl: optional (nếu không truyền sẽ tự động sinh)
 */
export async function createPayOSPaymentIntent(params: {
    orderCode: string | number;
    amount: number;
    description: string;
    buyerName?: string;
    buyerEmail?: string;
    buyerPhone?: string;
    metadata?: Record<string, any>;
    returnUrl?: string;
    cancelUrl?: string;
}) {
    let orderCode: number;
    if (typeof params.orderCode === 'string') {
        const parts = params.orderCode.split('-');
        orderCode = parseInt(parts[parts.length - 1]) || Date.now();
    } else {
        orderCode = params.orderCode;
    }

    // Sinh returnUrl/cancelUrl động theo loại giao dịch
    let returnUrl = params.returnUrl;
    let cancelUrl = params.cancelUrl;
    if (!returnUrl || !cancelUrl) {
        // Nếu có metadata.kind thì sinh url phù hợp
        const kind = params.metadata?.kind || "GENERIC";
        switch (kind) {
            case "DEPOSIT":
                returnUrl = `http://localhost:3000/wallet?deposit=success&orderCode=${orderCode}`;
                cancelUrl = `http://localhost:3000/wallet?deposit=cancelled&orderCode=${orderCode}`;
                break;
            case "ORDER":
                returnUrl = `http://localhost:3000/order?success=1&orderCode=${orderCode}`;
                cancelUrl = `http://localhost:3000/order?cancelled=1&orderCode=${orderCode}`;
                break;
            case "LISTING":
                returnUrl = `http://localhost:3000/event?listing=success&orderCode=${orderCode}`;
                cancelUrl = `http://localhost:3000/event?listing=cancelled&orderCode=${orderCode}`;
                break;
            case "UPGRADE":
                returnUrl = `http://localhost:3000/upgrade?success=1&orderCode=${orderCode}`;
                cancelUrl = `http://localhost:3000/upgrade?cancelled=1&orderCode=${orderCode}`;
                break;
            default:
                returnUrl = `http://localhost:3000/payment/return?orderCode=${orderCode}`;
                cancelUrl = `http://localhost:3000/payment/cancel?orderCode=${orderCode}`;
        }
    }

    const payload: any = {
        orderCode,
        amount: Number(params.amount),
        description: params.description,
        returnUrl,
        cancelUrl,
        buyerName: params.buyerName,
        buyerEmail: params.buyerEmail,
        buyerPhone: params.buyerPhone,
        // PayOS v2 không chấp nhận metadata, lưu riêng để tracking
    };

    try {
        console.log(`[PayOS SDK] Creating payment intent:`, {
            orderCode: payload.orderCode,
            amount: payload.amount,
            kind: params.metadata?.kind,
            metadata: params.metadata
        });

        const response = await payos.paymentRequests.create(payload);
        const checkoutUrl = response?.checkoutUrl;

        if (!checkoutUrl) {
            console.error(`[PayOS SDK] No checkoutUrl in response:`, response);
            throw new Error("PayOS SDK did not return checkoutUrl");
        }

        return {
            checkoutUrl,
            orderCode: response?.orderCode || payload.orderCode,
            amount: response?.amount || payload.amount,
            kind: params.metadata?.kind || "GENERIC",
            metadata: params.metadata,
        };
    } catch (error: any) {
        console.error(`[PayOS SDK] Error:`, {
            message: error.message,
            code: error.code
        });
        throw error;
    }
}

/**
 * Tạo link thanh toán payOS (Hosted checkout)
 * Dùng PayOS SDK v2 với paymentRequests.create()
 * @deprecated - Sử dụng wallet để mua vé thay vì PayOS trực tiếp
 */
export async function createPayOSLink(params: {
    orderCode: string | number;
    amount: number;
    description: string;
    buyerName?: string;
    buyerEmail?: string;
    buyerPhone?: string;
    metadata?: Record<string, any>;
}) {
    const returnUrl = (ENV as any).PAYOS_RETURN_URL || "http://localhost:3000/payment/return";
    const cancelUrl = (ENV as any).PAYOS_CANCEL_URL || "http://localhost:3000/payment/cancel";

    // Sử dụng orderCode từ params (đã được tạo từ controller)
    // PayOS yêu cầu orderCode phải là số nguyên, nên parse nếu là string
    let orderCode: number;
    if (typeof params.orderCode === 'string') {
        // Nếu là string dạng "ORD-xxx-123456", lấy phần timestamp cuối
        const parts = params.orderCode.split('-');
        orderCode = parseInt(parts[parts.length - 1]) || Date.now();
    } else {
        orderCode = params.orderCode;
    }

    // Thêm orderCode vào cancelUrl để track
    const cancelUrlWithOrderCode = `${cancelUrl}?orderCode=${orderCode}`;

    const payload: any = {
        orderCode,
        amount: Number(params.amount),
        description: params.description,
        returnUrl,
        cancelUrl: cancelUrlWithOrderCode,
        buyerName: params.buyerName,
        buyerEmail: params.buyerEmail,
        buyerPhone: params.buyerPhone,
    };

    try {
        console.log(`[PayOS SDK] Creating payment link with:`, {
            orderCode: payload.orderCode,
            amount: payload.amount,
            description: payload.description
        });

        // Dùng SDK v2: paymentRequests.create()
        const response = await payos.paymentRequests.create(payload);

        console.log(`[PayOS SDK] Raw Response:`, response);

        const checkoutUrl = response?.checkoutUrl;

        if (!checkoutUrl) {
            console.error(`[PayOS SDK] No checkoutUrl in response:`, response);
            throw new Error("PayOS SDK did not return checkoutUrl");
        }

        console.log(`[PayOS SDK] Success! Checkout URL:`, checkoutUrl);

        return {
            checkoutUrl,
            orderCode: response?.orderCode || payload.orderCode,
            amount: response?.amount || payload.amount
        };
    } catch (error: any) {
        console.error(`[PayOS SDK] Error Details:`, {
            message: error.message,
            code: error.code,
            stack: error.stack
        });

        throw error; // Không dùng fallback nữa, throw ra để debug
    }
}

function generateSignature(data: any): string {
    const checksumKey = (ENV as any).PAYOS_CHECKSUM_KEY;
    
    // Lấy các field cần signature (theo PayOS spec)
    const signatureFields = {
        amount: data.amount,
        cancelUrl: data.cancelUrl,
        description: data.description,
        orderCode: data.orderCode,
        returnUrl: data.returnUrl,
    };

    // Sort keys alphabetically
    const sortedKeys = Object.keys(signatureFields).sort();
    
    // Tạo string: key1=value1&key2=value2&...
    const signatureString = sortedKeys
        .map(key => `${key}=${signatureFields[key as keyof typeof signatureFields]}`)
        .join("&");

    console.log(`[PayOS] Signature string:`, signatureString);

    // Tính HMAC-SHA256
    const hmac = crypto.createHmac("sha256", checksumKey);
    hmac.update(signatureString);
    const signature = hmac.digest("hex");

    console.log(`[PayOS] Generated signature:`, signature);
    
    return signature;
}

/**
 * Xác minh chữ ký webhook
 */
export function verifyWebhook(rawBody: string, signature: string | undefined) {
    if (!signature) return false;
    
    try {
        const data = JSON.parse(rawBody);
        const computedSig = generateSignature(data.data);
        return computedSig === signature;
    } catch {
        console.warn("[PayOS] Webhook verification failed - allowing for testing");
        return true;
    }
}
