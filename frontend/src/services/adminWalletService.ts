// src/services/adminWalletService.ts
import axiosClient from "../api/axiosClient";

interface ApiResponse<T> {
  status: boolean;
  message?: string;
  data?: T;
  error?: string;
}

export interface AdminWalletInfo {
  _id: string;
  balance: number;
  totalDeposited: number;
  totalWithdrawn: number;
  currency: string;
  lastTransactionAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  _id: string;
  type: string;
  amount: number;
  status: string;
  description: string;
  createdAt: string;
  fromWallet?: any;
  toWallet?: any;
  eventId?: any;
}

export interface WalletStatistics {
  totalBalance: number;
  totalDeposited: number;
  totalWithdrawn: number;
  transactionCount: number;
  revenueFromEvents: number;
}

export const adminWalletApi = {
  // 1. Lấy thông tin admin wallet
  getWalletInfo: async (): Promise<AdminWalletInfo> => {
    const response = await axiosClient.get<ApiResponse<AdminWalletInfo>>('/api/admin/wallet');
    if (!response.data.status || !response.data.data) {
      throw new Error(response.data.message || 'Failed to get wallet info');
    }
    return response.data.data;
  },

  // 2. Lấy lịch sử giao dịch
  getTransactionHistory: async (page: number = 1, limit: number = 20, type?: string): Promise<{
    transactions: Transaction[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> => {
    const params: any = { page, limit };
    if (type) params.type = type;
    
    const response = await axiosClient.get<ApiResponse<{
      transactions: Transaction[];
      pagination: any;
    }>>('/api/admin/wallet/transactions', { params });
    
    if (!response.data.status || !response.data.data) {
      throw new Error(response.data.message || 'Failed to get transaction history');
    }
    return response.data.data;
  },

  // 3. Lấy thống kê
  getStatistics: async (startDate?: string, endDate?: string): Promise<WalletStatistics> => {
    const params: any = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    
    const response = await axiosClient.get<ApiResponse<WalletStatistics>>('/api/admin/wallet/statistics', { params });
    if (!response.data.status || !response.data.data) {
      throw new Error(response.data.message || 'Failed to get statistics');
    }
    return response.data.data;
  },

  // 4. Rút tiền
  withdrawFunds: async (amount: number, description: string, metadata?: any): Promise<{
    wallet: AdminWalletInfo;
    transaction: Transaction;
  }> => {
    const response = await axiosClient.post<ApiResponse<{
      wallet: AdminWalletInfo;
      transaction: Transaction;
    }>>('/api/admin/wallet/withdraw', { amount, description, metadata });
    
    if (!response.data.status || !response.data.data) {
      throw new Error(response.data.message || 'Failed to withdraw funds');
    }
    return response.data.data;
  },
};

