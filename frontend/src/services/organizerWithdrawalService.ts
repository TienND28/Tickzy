// src/services/organizerWithdrawalService.ts
import axiosClient from "../api/axiosClient";
import { createNotification, getNotificationTypes, getNotificationTargets } from "./notificationService";

interface ApiResponse<T> {
  status?: boolean;
  success?: boolean;
  message?: string;
  data?: T;
  error?: string;
}

export interface WithdrawalRequestResult {
  success: boolean;
  message: string;
  notificationId?: string;
}

/**
 * Service để organizer gửi yêu cầu rút tiền cho sự kiện đã kết thúc
 * Sử dụng notification API để thông báo cho admin
 */
export const organizerWithdrawalApi = {
  /**
   * Gửi yêu cầu rút tiền cho một sự kiện đã kết thúc
   * Tạo notification cho admin để admin biết và duyệt
   */
  requestWithdrawal: async (eventId: string, eventName: string, organizerShare: number): Promise<WithdrawalRequestResult> => {
    try {
      // Lấy notification types và targets
      const [types, targets] = await Promise.all([
        getNotificationTypes(),
        getNotificationTargets()
      ]);

      // Tìm hoặc tạo notification type cho withdrawal request
      let withdrawalType = types.find(t => t.key === 'withdrawal_request');
      if (!withdrawalType) {
        // Nếu chưa có, sử dụng type đầu tiên hoặc tạo mới (nhưng không được sửa backend)
        withdrawalType = types.find(t => t.key === 'info') || types[0];
      }

      // Tìm notification target cho admin
      let adminTarget = targets.find(t => t.key === 'admin');
      if (!adminTarget) {
        // Nếu chưa có, sử dụng target "all" hoặc target đầu tiên
        adminTarget = targets.find(t => t.key === 'all') || targets[0];
      }

      if (!withdrawalType || !adminTarget) {
        throw new Error('Không tìm thấy loại thông báo hoặc đối tượng thông báo phù hợp');
      }

      // Format số tiền
      const formattedAmount = new Intl.NumberFormat('vi-VN').format(organizerShare) + ' ₫';

      // Tạo notification cho admin
      const notification = await createNotification({
        title: `Yêu cầu rút tiền từ organizer - Sự kiện: ${eventName}`,
        content: `Organizer yêu cầu rút tiền cho sự kiện "${eventName}" (Mã: ${eventId}).\n\nSố tiền yêu cầu: ${formattedAmount}\n\nVui lòng kiểm tra và duyệt yêu cầu này.`,
        type: withdrawalType._id,
        target: adminTarget._id,
      });

      return {
        success: true,
        message: 'Yêu cầu rút tiền đã được gửi thành công. Admin sẽ xem xét và duyệt yêu cầu của bạn.',
        notificationId: notification._id,
      };
    } catch (error: any) {
      console.error('Error requesting withdrawal:', error);
      throw new Error(error.message || 'Không thể gửi yêu cầu rút tiền. Vui lòng thử lại.');
    }
  },

  /**
   * Kiểm tra xem sự kiện đã được settle chưa
   * Sử dụng API revenue detail để kiểm tra
   */
  checkSettlementStatus: async (eventId: string): Promise<{ isSettled: boolean; organizerShare: number }> => {
    try {
      const response = await axiosClient.get(`/api/organizer/revenue/events/${eventId}`);
      const data = response.data as any;
      
      console.log('🔍 [organizerWithdrawalService] API Response:', data);
      
      // ✅ FIXED: API trả về { success: true, data: { eventRevenue: {...}, event: {...}, orderStats: [...] } }
      if (data.success && data.data) {
        const eventRevenue = data.data.eventRevenue;
        
        // Nếu chưa có revenue record (eventRevenue = null)
        if (!eventRevenue) {
          console.log('⚠️ [organizerWithdrawalService] No revenue record found for event:', eventId);
          return {
            isSettled: false,
            organizerShare: 0,
          };
        }
        
        // ✅ FIXED: Truy cập đúng path: data.data.eventRevenue.organizerShare
        return {
          isSettled: eventRevenue.isSettled || false,
          organizerShare: eventRevenue.organizerShare || 0,
        };
      }
      
      console.warn('⚠️ [organizerWithdrawalService] Invalid API response structure:', data);
      return {
        isSettled: false,
        organizerShare: 0,
      };
    } catch (error: any) {
      console.error('❌ [organizerWithdrawalService] Error checking settlement status:', error);
      console.error('❌ [organizerWithdrawalService] Error response:', error.response?.data);
      return {
        isSettled: false,
        organizerShare: 0,
      };
    }
  },
};

