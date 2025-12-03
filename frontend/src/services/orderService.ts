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

/**
 * Lấy chi tiết một vé theo ticketId
 * GET /api/order/ticket/:ticketId
 */
export async function getTicketDetail(ticketId: string): Promise<BackendTicket> {
  try {
    const response = await axiosClient.get<ApiResponse<BackendTicket>>(`/api/order/ticket/${ticketId}`);
    const body = response.data;

    if (!body?.success || !body?.data) {
      throw new Error(body?.message || "Không nhận được dữ liệu vé");
    }

    return body.data as BackendTicket;
  } catch (error: any) {
    throw normalizeError(error);
  }
}

/**
 * Lọc orders theo trạng thái sự kiện
 * GET /api/order/filter/:filterType
 * filterType: 'upcoming' | 'past' | 'can-review'
 */
export async function getOrdersByEventStatus(
  filterType: 'upcoming' | 'past' | 'can-review'
): Promise<BackendTicket[]> {
  try {
    const response = await axiosClient.get<ApiResponse<BackendTicket[]>>(`/api/order/filter/${filterType}`);
    const body = response.data;

    if (!body?.success || !Array.isArray(body?.data)) {
      throw new Error(body?.message || "Không nhận được danh sách orders");
    }

    return body.data as BackendTicket[];
  } catch (error: any) {
    throw normalizeError(error);
  }
}

/**
 * Lấy danh sách orders của user hiện tại
 * GET /api/order
 */
export async function getMyOrders(): Promise<any[]> {
  try {
    const response = await axiosClient.get<ApiResponse<any[]>>("/api/order");
    const body = response.data;

    if (!body?.success || !Array.isArray(body?.data)) {
      throw new Error(body?.message || "Không nhận được danh sách orders");
    }

    return body.data;
  } catch (error: any) {
    throw normalizeError(error);
  }
}

/**
 * Hủy đơn hàng bằng orderId
 * LƯU Ý: Backend hiện tại không có endpoint để cancel order bằng orderId
 * Function này sẽ throw error để thông báo rằng không thể cancel
 */
export async function cancelOrder(orderId: string): Promise<{ success: boolean; message: string; data?: any }> {
  // Backend không có endpoint để cancel order bằng orderId
  // Chỉ có cancelOrderPayment trong payos.controller.ts nhưng cần orderCode (PayOS) và không được expose
  throw new Error("Backend không có endpoint để hủy đơn hàng. Vui lòng liên hệ admin để thêm tính năng này.");
}
export async function getAttendeesCountByEventId(eventId: string): Promise<number> {
  try {
    const response = await axiosClient.get<ApiResponse<any[]>>("/api/order", {
      params: { limit: 1000 } // Lấy tối đa 1000 orders
    });
    
    const body = response.data;
    
    if (!body?.success || !Array.isArray(body?.data)) {
      console.warn('[getAttendeesCountByEventId] Không nhận được danh sách orders');
      return 0;
    }

    // Filter orders theo eventId và status PAID, sau đó tính tổng quantity
    const eventOrders = body.data.filter((order: any) => {
      const orderEventId = typeof order.eventId === 'object' 
        ? order.eventId._id || order.eventId.id 
        : order.eventId;
      return orderEventId === eventId && order.status === 'PAID';
    });

    const totalAttendees = eventOrders.reduce((sum: number, order: any) => {
      return sum + (order.quantity || 0);
    }, 0);

    return totalAttendees;
  } catch (error: any) {
    console.error('[getAttendeesCountByEventId] Error:', error);
    // Nếu lỗi (có thể do không có quyền), trả về 0
    return 0;
  }
}

/**
 * Lấy số lượng attendees cho nhiều events cùng lúc
 * @param eventIds - Mảng các eventId cần lấy số lượng attendees
 * @returns Map với key là eventId và value là số lượng attendees
 */
export async function getAttendeesCountByEventIds(eventIds: string[]): Promise<Map<string, number>> {
  const attendeesMap = new Map<string, number>();
  
  // Khởi tạo tất cả eventIds với giá trị 0
  eventIds.forEach(id => {
    attendeesMap.set(id, 0);
  });

  try {
    // Gọi API để lấy tất cả orders
    const response = await axiosClient.get<ApiResponse<any[]>>("/api/order", {
      params: { limit: 1000 }
    });
    
    const body = response.data;
    
    if (!body?.success || !Array.isArray(body?.data)) {
      console.warn('[getAttendeesCountByEventIds] Không nhận được danh sách orders');
      return attendeesMap;
    }

    // Group orders theo eventId và tính tổng quantity cho mỗi event
    body.data.forEach((order: any) => {
      if (order.status !== 'PAID') return;
      
      const orderEventId = typeof order.eventId === 'object' 
        ? order.eventId._id || order.eventId.id 
        : order.eventId;
      
      if (orderEventId && eventIds.includes(orderEventId)) {
        const currentCount = attendeesMap.get(orderEventId) || 0;
        attendeesMap.set(orderEventId, currentCount + (order.quantity || 0));
      }
    });

    return attendeesMap;
  } catch (error: any) {
    console.error('[getAttendeesCountByEventIds] Error:', error);
    return attendeesMap;
  }
}

const orderService = {
  createOrderWithWallet,
  getMyTickets,
  getTicketDetail,
  getOrdersByEventStatus,
  getMyOrders,
  cancelOrder,
  getAttendeesCountByEventId,
  getAttendeesCountByEventIds,
};

export default orderService;


