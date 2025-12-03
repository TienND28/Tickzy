import axiosClient from "../api/axiosClient";

// Interface cho API response
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface WalletInfo {
  walletId: string;
  userId: string;
  balance: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
}

export interface DepositIntentPayload {
  amount: number;
  description?: string;
}

export interface DepositIntentData {
  orderCode: string | number;
  transactionId: string;
  amount: number;
  description: string;
  checkoutUrl: string;
}

export interface DepositStatusResult {
  found: boolean;
  status: string | null;
  transaction?: {
    transactionId: string;
    amount: number;
    status: string;
    description: string;
    createdAt: string;
    completedAt?: string;
  } | null;
}

export interface WalletPaymentPayload {
  amount: number;
  description?: string;
  eventId?: string;
}

export interface WalletPaymentResult {
  wallet?: {
    walletId: string;
    balance: number;
  };
  transaction?: {
    transactionId: string;
    amount: number;
    status: string;
  };
}

const normalizeError = (error: any): Error => {
  const message =
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Có lỗi xảy ra. Vui lòng thử lại.";
  return new Error(message);
};

export async function getWalletInfo(): Promise<WalletInfo> {
  try {
    const response = await axiosClient.get("/api/user/wallet");
    return response.data as WalletInfo;
  } catch (error: any) {
    throw normalizeError(error);
  }
}

export async function createDepositIntent(payload: DepositIntentPayload): Promise<DepositIntentData> {
  try {
    const response = await axiosClient.post<ApiResponse<DepositIntentData>>("/api/user/wallet/create-deposit", payload);
    const body = response.data;
    if (!body?.success || !body?.data) {
      throw new Error(body?.message || "Không nhận được dữ liệu tạo giao dịch");
    }
    return body.data as DepositIntentData;
  } catch (error: any) {
    throw normalizeError(error);
  }
}

export async function checkDepositStatus(orderCode: string): Promise<DepositStatusResult> {
  try {
    const response = await axiosClient.get<ApiResponse<DepositStatusResult>>(`/api/user/wallet/check-deposit/${orderCode}`);
    const body = response.data;
    if (!body?.success || !body?.data) {
      throw new Error(body?.message || "Không nhận được dữ liệu trạng thái giao dịch");
    }
    return body.data as DepositStatusResult;
  } catch (error: any) {
    throw normalizeError(error);
  }
}

export async function payWithWallet(payload: WalletPaymentPayload): Promise<WalletPaymentResult> {
  try {
    const response = await axiosClient.post("/api/user/wallet/payment", payload);
    return response.data as WalletPaymentResult;
  } catch (error: any) {
    throw normalizeError(error);
  }
}

export interface TransactionHistoryParams {
  page?: number;
  limit?: number;
  type?: 'deposit' | 'purchase' | 'refund' | 'transfer' | 'payout' | 'withdrawal';
}

export interface TransactionHistoryResponse {
  success: boolean;
  data: Array<{
    _id: string;
    type: 'deposit' | 'purchase' | 'refund' | 'transfer' | 'payout' | 'withdrawal';
    amount: number;
    currency: string;
    description: string;
    status: 'pending' | 'completed' | 'failed' | 'cancelled';
    createdAt: string;
    updatedAt: string;
    completedAt?: string;
    orderId?: any;
    eventId?: any;
    fromWallet?: any;
    toWallet?: any;
  }>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export async function getTransactionHistory(params?: TransactionHistoryParams): Promise<TransactionHistoryResponse> {
  try {
    // ✅ FIXED: Vì backend chưa có API /api/user/wallet/transactions, 
    // chúng ta sẽ lấy transactions từ các nguồn khác:
    // 1. Purchase transactions từ orders
    // 2. Deposit transactions từ localStorage (được lưu khi tạo deposit intent)
    
    const transactions: any[] = [];
    
    // 1. Lấy purchase transactions từ orders
    try {
      const ordersResponse = await axiosClient.get("/api/order/my-orders", {
        params: { limit: 100, skip: 0 }
      });
      
      if (ordersResponse.data?.success && Array.isArray(ordersResponse.data.data)) {
        const orders = ordersResponse.data.data;
        orders.forEach((order: any) => {
          if (order.transactionId && order.status === "PAID") {
            transactions.push({
              _id: order.transactionId._id || order.transactionId,
              type: "purchase",
              amount: order.totalAmount || 0,
              currency: "VND",
              description: order.transactionId?.description || `Mua vé ${order.ticketTypeName || ""}`,
              status: "completed",
              createdAt: order.createdAt || order.transactionId?.createdAt,
              updatedAt: order.updatedAt || order.transactionId?.updatedAt,
              orderId: order._id,
              eventId: order.eventId?._id || order.eventId,
              fromWallet: order.transactionId?.fromWallet,
            });
          }
        });
      }
    } catch (orderError) {
      console.warn("Failed to fetch orders for transactions:", orderError);
    }
    
    // 2. Lấy deposit transactions từ localStorage
    try {
      const depositTransactionsKey = "wallet_deposit_transactions";
      const storedDeposits = localStorage.getItem(depositTransactionsKey);
      if (storedDeposits) {
        const deposits = JSON.parse(storedDeposits);
        deposits.forEach((deposit: any) => {
          transactions.push({
            _id: deposit.transactionId || deposit.id,
            type: "deposit",
            amount: deposit.amount,
            currency: "VND",
            description: deposit.description || `Nạp tiền ${deposit.amount.toLocaleString("vi-VN")} VND`,
            status: deposit.status || "pending",
            createdAt: deposit.createdAt || deposit.date,
            updatedAt: deposit.updatedAt || deposit.date,
            paymentReference: deposit.orderCode,
            toWallet: deposit.walletId,
          });
        });
      }
    } catch (localStorageError) {
      console.warn("Failed to load deposit transactions from localStorage:", localStorageError);
    }
    
    // Sắp xếp theo thời gian tạo (mới nhất trước)
    transactions.sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return dateB - dateA;
    });
    
    // Pagination
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const skip = (page - 1) * limit;
    const paginatedTransactions = transactions.slice(skip, skip + limit);
    
    // Filter by type if specified
    let filteredTransactions = paginatedTransactions;
    if (params?.type) {
      filteredTransactions = paginatedTransactions.filter((tx: any) => {
        if (params.type === "purchase") return tx.type === "purchase";
        if (params.type === "deposit") return tx.type === "deposit";
        return true;
      });
    }
    
    return {
      success: true,
      data: filteredTransactions,
      pagination: {
        page,
        limit,
        total: transactions.length,
        totalPages: Math.ceil(transactions.length / limit),
      },
    };
  } catch (error: any) {
    throw normalizeError(error);
  }
}

const walletService = {
  getWalletInfo,
  createDepositIntent,
  checkDepositStatus,
  payWithWallet,
  getTransactionHistory,
};

export default walletService;

