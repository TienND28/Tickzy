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

const walletService = {
  getWalletInfo,
  createDepositIntent,
  checkDepositStatus,
  payWithWallet,
};

export default walletService;

