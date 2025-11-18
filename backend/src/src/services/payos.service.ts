import { payos, PAYOS_RETURN_URL, PAYOS_CANCEL_URL } from "../integrations/payos.client";
import { ENV } from "../configs/env";

/**
 * Tạo link thanh toán payOS (Hosted checkout)
 * - orderCode phải DUY NHẤT cho mỗi giao dịch (dùng để idempotent).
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
    const payload: any = {
        orderCode: params.orderCode,
        amount: Number(params.amount),
        description: params.description,
        returnUrl: PAYOS_RETURN_URL || (ENV as any).PUBLIC_CLIENT_URL || "",
        cancelUrl: PAYOS_CANCEL_URL || (ENV as any).PUBLIC_CLIENT_URL || "",
        buyerName: params.buyerName,
        buyerEmail: params.buyerEmail,
        buyerPhone: params.buyerPhone,
        currency: (ENV as any).CURRENCY || "VND",
        items: [],
        metadata: params.metadata || {},
    };

    const link = await (payos as any).createPaymentLink(payload);
    // thường sẽ có: link.checkoutUrl / checkout_url / orderCode...
    return link;
}

/**
 * Xác minh chữ ký webhook: dùng raw body + header X-Signature
 */
export function verifyWebhook(rawBody: string, signature: string | undefined) {
    if (!signature) return false;
    // SDK payOS có sẵn hàm verifyPaymentWebhook(rawBody, signature)
    try {
        return (payos as any).verifyPaymentWebhook(rawBody, signature);
    } catch {
        return false;
    }
}
