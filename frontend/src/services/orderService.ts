import axiosClient from "../api/axiosClient";

export interface CreateOrderPayload {
  eventId: string;
  quantity: number;
  ticketTypeIndex: number;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  notes?: string;
}

export interface CreateOrderResult {
  orderId: string;
  status: "PENDING" | "PAID" | "FAILED" | "CANCELLED";
  totalAmount: number;
  quantity: number;
  ticketTypeName: string;
  ticketTypeIndex: number;
  ticketPrice: number;
  transactionId: string;
  remainingBalance: number;
  createdAt: string;
}

const normalizeError = (error: any): Error => {
  const message =
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Không thể tạo đơn hàng. Vui lòng thử lại.";
  return new Error(message);
};

export async function createOrderWithWallet(
  payload: CreateOrderPayload
): Promise<CreateOrderResult> {
  try {
    const response = await axiosClient.post("/api/order", payload);
    const body = response.data;

    if (!body?.success || !body?.data) {
      throw new Error(body?.message || "Không nhận được dữ liệu đơn hàng");
    }

    return body.data as CreateOrderResult;
  } catch (error: any) {
    throw normalizeError(error);
  }
}

const orderService = {
  createOrderWithWallet,
};

export default orderService;


