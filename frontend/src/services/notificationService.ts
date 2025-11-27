import axiosClient from '../api/axiosClient';

// Types
export interface NotificationType {
  _id: string;
  key: string;
  description?: string;
}

export interface NotificationTarget {
  _id: string;
  key: string;
  description?: string;
}

export interface Notification {
  _id: string;
  title: string;
  content: string;
  type: NotificationType | string; // Can be populated object or just ID
  target: NotificationTarget | string; // Can be populated object or just ID
  targetUsers?: string[];
  isActive?: boolean;
  image?: string; // Image URL from Cloudinary
  createdAt: string;
  updatedAt: string;
}

export interface NotificationListResponse {
  data: Notification[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateNotificationData {
  title: string;
  content: string;
  type: string; // NotificationType _id
  target: string; // NotificationTarget _id
  image?: File | null; // Optional image file for upload
}

export interface UpdateNotificationData extends Partial<CreateNotificationData> {
  isActive?: boolean;
  image?: File | null; // Optional image file for upload
}

export interface NotificationFilters {
  page?: number;
  limit?: number;
  search?: string;
  type?: string;
  target?: string;
  sortField?: string;
  sortOrder?: 'asc' | 'desc';
  status?: 'all' | 'active' | 'deleted';
}

/**
 * Notification Service - Kết nối với backend notification APIs
 * Backend routes: 
 * - GET /api/notifications/types
 * - GET /api/notifications/targets
 * - GET /api/notifications/ (với filters)
 * - GET /api/notifications/:id
 * - POST /api/notifications/
 * - PUT /api/notifications/:id
 * - DELETE /api/notifications/:id?force=true
 * - PATCH /api/notifications/:id/restore
 */

/**
 * Lấy danh sách tất cả notification types
 * GET /api/notifications/types
 */
export const getNotificationTypes = async (): Promise<NotificationType[]> => {
  try {
    const response = await axiosClient.get('/api/notifications/types');
    const data = response.data;
    
    // Backend có thể trả về array trực tiếp hoặc wrapped
    if (Array.isArray(data)) {
      return data;
    } else if (data.data && Array.isArray(data.data)) {
      return data.data;
    }
    
    return [];
  } catch (error: any) {
    console.error('Get notification types error:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy danh sách loại thông báo');
  }
};

/**
 * Lấy danh sách tất cả notification targets
 * GET /api/notifications/targets
 */
export const getNotificationTargets = async (): Promise<NotificationTarget[]> => {
  try {
    const response = await axiosClient.get('/api/notifications/targets');
    const data = response.data;
    
    // Backend có thể trả về array trực tiếp hoặc wrapped
    if (Array.isArray(data)) {
      return data;
    } else if (data.data && Array.isArray(data.data)) {
      return data.data;
    }
    
    return [];
  } catch (error: any) {
    console.error('Get notification targets error:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy danh sách đối tượng thông báo');
  }
};

/**
 * Lấy danh sách notifications với filters
 * GET /api/notifications/?page=1&limit=10&search=...&type=...&target=...&status=...
 */
export const getAllNotifications = async (
  filters?: NotificationFilters
): Promise<NotificationListResponse> => {
  try {
    const params: any = {};
    
    if (filters?.page) params.page = filters.page;
    if (filters?.limit) params.limit = filters.limit;
    if (filters?.search) params.search = filters.search;
    if (filters?.type) params.type = filters.type;
    if (filters?.target) params.target = filters.target;
    if (filters?.sortField) params.sortField = filters.sortField;
    if (filters?.sortOrder) params.sortOrder = filters.sortOrder;
    if (filters?.status) params.status = filters.status;
    
    const response = await axiosClient.get('/api/notifications/', { params });
    const data = response.data;
    
    // Backend trả về { data: [], total, page, limit, totalPages }
    if (data.data && Array.isArray(data.data)) {
      return {
        data: data.data,
        total: data.total || 0,
        page: data.page || 1,
        limit: data.limit || 10,
        totalPages: data.totalPages || 0,
      };
    }
    
    // Fallback nếu format khác
    return {
      data: Array.isArray(data) ? data : [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
    };
  } catch (error: any) {
    console.error('Get all notifications error:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy danh sách thông báo');
  }
};

/**
 * Lấy chi tiết notification theo ID
 * GET /api/notifications/:id
 */
export const getNotificationById = async (id: string): Promise<Notification> => {
  try {
    const response = await axiosClient.get(`/api/notifications/${id}`);
    const data = response.data;
    
    // Backend có thể trả về object trực tiếp hoặc wrapped
    if (data._id || data.id) {
      return data;
    } else if (data.data) {
      return data.data;
    }
    
    throw new Error('Notification not found');
  } catch (error: any) {
    console.error('Get notification by id error:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy chi tiết thông báo');
  }
};

/**
 * Tạo notification mới
 * POST /api/notifications/
 * Hỗ trợ upload hình ảnh qua FormData
 */
export const createNotification = async (
  notificationData: CreateNotificationData
): Promise<Notification> => {
  try {
    // Nếu có file image, sử dụng FormData
    if (notificationData.image instanceof File) {
      const formData = new FormData();
      formData.append('title', notificationData.title);
      formData.append('content', notificationData.content);
      formData.append('type', notificationData.type);
      formData.append('target', notificationData.target);
      formData.append('image', notificationData.image);

      const response = await axiosClient.post('/api/notifications/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      const data = response.data;
      
      // Backend có thể trả về object trực tiếp hoặc wrapped
      if (data._id || data.id) {
        return data;
      } else if (data.data) {
        return data.data;
      }
      return data;
    } else {
      // Không có file, gửi JSON bình thường
      const response = await axiosClient.post('/api/notifications/', notificationData);
      const data = response.data;
      
      if (data._id || data.id) {
        return data;
      } else if (data.data) {
        return data.data;
      }
      return data;
    }
  } catch (error: any) {
    console.error('Create notification error:', error);
    throw new Error(error.response?.data?.message || 'Không thể tạo thông báo');
  }
};

/**
 * Cập nhật notification
 * PUT /api/notifications/:id
 * Hỗ trợ upload hình ảnh qua FormData
 */
export const updateNotification = async (
  id: string,
  notificationData: UpdateNotificationData
): Promise<Notification> => {
  try {
    // Nếu có file image, sử dụng FormData
    if (notificationData.image instanceof File) {
      const formData = new FormData();
      
      // Chỉ append các field có giá trị
      if (notificationData.title !== undefined) {
        formData.append('title', notificationData.title);
      }
      if (notificationData.content !== undefined) {
        formData.append('content', notificationData.content);
      }
      if (notificationData.type !== undefined) {
        formData.append('type', notificationData.type);
      }
      if (notificationData.target !== undefined) {
        formData.append('target', notificationData.target);
      }
      if (notificationData.isActive !== undefined) {
        formData.append('isActive', notificationData.isActive.toString());
      }
      
      formData.append('image', notificationData.image);

      const response = await axiosClient.put(`/api/notifications/${id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      const data = response.data;
      if (data._id || data.id) {
        return data;
      } else if (data.data) {
        return data.data;
      }
      return data;
    } else {
      // Không có file, gửi JSON bình thường
      const response = await axiosClient.put(`/api/notifications/${id}`, notificationData);
      const data = response.data;
      
      if (data._id || data.id) {
        return data;
      } else if (data.data) {
        return data.data;
      }
      return data;
    }
  } catch (error: any) {
    console.error('Update notification error:', error);
    throw new Error(error.response?.data?.message || 'Không thể cập nhật thông báo');
  }
};

/**
 * Xóa notification (soft delete hoặc force delete)
 * DELETE /api/notifications/:id (soft delete)
 * DELETE /api/notifications/:id?force=true (permanent delete)
 */
export const deleteNotification = async (
  id: string,
  force: boolean = false
): Promise<void> => {
  try {
    const params = force ? { force: 'true' } : {};
    await axiosClient.delete(`/api/notifications/${id}`, { params });
  } catch (error: any) {
    console.error('Delete notification error:', error);
    throw new Error(error.response?.data?.message || 'Không thể xóa thông báo');
  }
};

/**
 * Khôi phục notification đã bị xóa
 * PATCH /api/notifications/:id/restore
 */
export const restoreNotification = async (id: string): Promise<Notification> => {
  try {
    const response = await axiosClient.patch(`/api/notifications/${id}/restore`);
    const data = response.data;
    
    // Backend có thể trả về object trực tiếp hoặc wrapped
    if (data._id || data.id) {
      return data;
    } else if (data.data) {
      return data.data;
    }
    
    return data;
  } catch (error: any) {
    console.error('Restore notification error:', error);
    throw new Error(error.response?.data?.message || 'Không thể khôi phục thông báo');
  }
};

