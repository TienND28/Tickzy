import axiosClient from "../api/axiosClient";

// Interface cho API response
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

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
    const response = await axiosClient.post<ApiResponse<CreateOrderResult>>("/api/order", payload);
    const body = response.data;

    if (!body?.success || !body?.data) {
      throw new Error(body?.message || "Không nhận được dữ liệu đơn hàng");
    }

    return body.data as CreateOrderResult;
  } catch (error: any) {
    throw normalizeError(error);
  }
}

export interface BackendTicket {
  ticketId: string;
  ticketCode: string;
  orderId: string;
  qrCode: string;
  qrData: string;
  status: "valid" | "expired" | "used";
  isUsed: boolean;
  usedAt?: string;
  quantity: number;
  ticketIndex: number;
  ticketTypeName: string;
  ticketTypeIndex: number;
  ticketPrice: number;
  totalAmount: number;
  event: {
    id: string;
    name: string;
    description?: string;
    startTime?: string;
    endTime?: string;
    eventImage?: string;
    coverImage?: string;
    venue?: any;
    customVenue?: {
      country?: string;
      province?: string;
      district?: string;
      ward?: string;
      street?: string;
    };
  };
  buyer: {
    name: string;
    email: string;
    phone: string;
  };
  purchasedAt: string;
}

export async function getMyTickets(): Promise<BackendTicket[]> {
  try {
    const response = await axiosClient.get<ApiResponse<BackendTicket[]>>("/api/order/my-tickets");
    const body = response.data;

    if (!body?.success || !Array.isArray(body?.data)) {
      throw new Error(body?.message || "Không nhận được danh sách vé");
    }

    return body.data as BackendTicket[];
  } catch (error: any) {
    throw normalizeError(error);
  }
}

const orderService = {
  createOrderWithWallet,
  getMyTickets,
};

export default orderService;


