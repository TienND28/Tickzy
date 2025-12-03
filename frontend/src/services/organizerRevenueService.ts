// src/services/organizerRevenueService.ts
import axiosClient from "../api/axiosClient";

export const organizerRevenueApi = {
  // 1. Lấy thống kê tổng quan
  getOverview: () => {
    return axiosClient.get('/organizer/revenue/overview');
  },

  // 2. Lấy danh sách sự kiện kèm doanh thu (HÀM NÀY ĐANG THIẾU -> CẦN THÊM VÀO)
  getOrganizerEventRevenues: (params: { page?: number; limit?: number; sortBy?: string; sortOrder?: string }) => {
    return axiosClient.get('/organizer/revenue/events', { params });
  },

  // 3. Lấy dữ liệu theo năm
  getMonthly: (year: number) => {
    return axiosClient.get('/organizer/revenue/monthly', {
      params: { year }
    });
  },

  // 4. Lấy dữ liệu theo khoảng ngày
  getByDateRange: (startDate: string, endDate: string) => {
    return axiosClient.get('/organizer/revenue/date-range', {
      params: { startDate, endDate }
    });
  }
};