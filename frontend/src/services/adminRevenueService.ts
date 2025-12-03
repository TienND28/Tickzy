// src/services/adminRevenueService.ts
import axiosClient from "../api/axiosClient";

interface ApiResponse<T> {
  status: boolean;
  message?: string;
  data?: T;
  error?: string;
}

export interface PendingSettlement {
  _id: string;
  eventId: {
    _id: string;
    name: string;
    startTime: string;
    endTime: string;
  };
  organizerId: {
    _id: string;
    name: string;
    email: string;
  };
  totalRevenue: number;
  platformFee: number;
  organizerShare: number;
  totalTicketsSold: number;
  eventEndTime: string;
  isSettled: boolean;
}

export interface RevenueOverview {
  adminWallet?: {
    balance: number;
    totalRevenue: number;
    totalWithdrawn: number;
  };
  total: {
    totalRevenue: number;
    totalPlatformFee: number;
    totalOrganizerShare: number;
    totalTicketsSold: number;
    totalEvents: number;
  };
  settled: {
    settledRevenue: number;
    settledPlatformFee: number;
    settledOrganizerShare: number;
    settledEvents: number;
  };
  pending: {
    pendingRevenue: number;
    pendingPlatformFee: number;
    pendingOrganizerShare: number;
    pendingEvents: number;
  };
  platformFeePercentage?: number;
  organizerSharePercentage?: number;
}

export interface SettlementResult {
  success: boolean;
  eventRevenue: any;
  transaction: any;
  organizerWallet: any;
  adminWallet: any;
}

export interface AutoSettleResult {
  total: number;
  success: number;
  failed: number;
  errors: Array<{
    eventId: string;
    error: string;
  }>;
}

export const adminRevenueApi = {
  // 1. Lấy tổng quan doanh thu
  getOverview: async (): Promise<RevenueOverview> => {
    const response = await axiosClient.get<ApiResponse<RevenueOverview>>('/api/admin/revenue/overview');
    if (!response.data.status || !response.data.data) {
      throw new Error(response.data.message || 'Failed to get revenue overview');
    }
    return response.data.data;
  },

  // 2. Lấy danh sách sự kiện cần phân chia
  getPendingSettlements: async (): Promise<PendingSettlement[]> => {
    const response = await axiosClient.get<ApiResponse<PendingSettlement[]>>('/api/admin/revenue/pending-settlements');
    if (!response.data.status || !response.data.data) {
      throw new Error(response.data.message || 'Failed to get pending settlements');
    }
    return response.data.data;
  },

  // 3. Phân chia doanh thu cho một sự kiện
  settleEventRevenue: async (eventId: string): Promise<SettlementResult> => {
    const response = await axiosClient.post<ApiResponse<SettlementResult>>(`/api/admin/revenue/settle/${eventId}`);
    if (!response.data.status || !response.data.data) {
      throw new Error(response.data.message || 'Failed to settle event revenue');
    }
    return response.data.data;
  },

  // 4. Tự động phân chia tất cả sự kiện đã kết thúc
  autoSettleAll: async (): Promise<AutoSettleResult> => {
    const response = await axiosClient.post<ApiResponse<AutoSettleResult>>('/api/admin/revenue/auto-settle');
    if (!response.data.status || !response.data.data) {
      throw new Error(response.data.message || 'Failed to auto settle events');
    }
    return response.data.data;
  },

  // 5. Lấy thống kê doanh thu của một sự kiện
  getEventRevenueStats: async (eventId: string): Promise<any> => {
    const response = await axiosClient.get<ApiResponse<any>>(`/api/admin/revenue/event/${eventId}`);
    if (!response.data.status || !response.data.data) {
      throw new Error(response.data.message || 'Failed to get event revenue stats');
    }
    return response.data.data;
  },
};

