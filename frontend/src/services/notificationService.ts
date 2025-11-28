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

// Type guards để kiểm tra kiểu dữ liệu an toàn
const isNotificationType = (obj: any): obj is NotificationType => {
  return obj && typeof obj === 'object' && typeof obj._id === 'string';
};

const isNotificationTarget = (obj: any): obj is NotificationTarget => {
  return obj && typeof obj === 'object' && typeof obj._id === 'string';
};

const isNotification = (obj: any): obj is Notification => {
  return obj && typeof obj === 'object' && (typeof obj._id === 'string' || typeof obj.id === 'string');
};

const isNotificationTypeArray = (obj: any): obj is NotificationType[] => {
  return Array.isArray(obj) && (obj.length === 0 || isNotificationType(obj[0]));
};

const isNotificationTargetArray = (obj: any): obj is NotificationTarget[] => {
  return Array.isArray(obj) && (obj.length === 0 || isNotificationTarget(obj[0]));
};

const isNotificationArray = (obj: any): obj is Notification[] => {
  return Array.isArray(obj) && (obj.length === 0 || isNotification(obj[0]));
};

const isNotificationListResponse = (obj: any): obj is NotificationListResponse => {
  return obj && 
    typeof obj === 'object' &&
    Array.isArray(obj.data) && 
    typeof obj.total === 'number' &&
    typeof obj.page === 'number' &&
    typeof obj.limit === 'number' &&
    typeof obj.totalPages === 'number';
};

/**
 * Lấy danh sách tất cả notification types
 * GET /api/notifications/types
 */
export const getNotificationTypes = async (): Promise<NotificationType[]> => {
  try {
    const response = await axiosClient.get('/api/notifications/types');
    const data = response.data as unknown;
    
    // Backend có thể trả về array trực tiếp hoặc wrapped
    if (isNotificationTypeArray(data)) {
      return data;
    } else if (data && typeof data === 'object' && 'data' in data) {
      const wrapped = data as { data: unknown };
      if (isNotificationTypeArray(wrapped.data)) {
        return wrapped.data;
      }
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
    const data = response.data as unknown;
    
    // Backend có thể trả về array trực tiếp hoặc wrapped
    if (isNotificationTargetArray(data)) {
      return data;
    } else if (data && typeof data === 'object' && 'data' in data) {
      const wrapped = data as { data: unknown };
      if (isNotificationTargetArray(wrapped.data)) {
        return wrapped.data;
      }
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
    const data = response.data as unknown;
    
    // Backend trả về { data: [], total, page, limit, totalPages }
    if (isNotificationListResponse(data)) {
      return data;
    } else if (data && typeof data === 'object' && 'data' in data) {
      const wrapped = data as any;
      if (Array.isArray(wrapped.data)) {
        return {
          data: wrapped.data,
          total: typeof wrapped.total === 'number' ? wrapped.total : 0,
          page: typeof wrapped.page === 'number' ? wrapped.page : 1,
          limit: typeof wrapped.limit === 'number' ? wrapped.limit : 10,
          totalPages: typeof wrapped.totalPages === 'number' ? wrapped.totalPages : 0,
        };
      }
    }
    
    // Fallback nếu format khác
    return {
      data: isNotificationArray(data) ? data : [],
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
    const data = response.data as unknown;
    
    // Backend có thể trả về object trực tiếp hoặc wrapped
    if (isNotification(data)) {
      return data;
    } else if (data && typeof data === 'object' && 'data' in data) {
      const wrapped = data as { data: unknown };
      if (isNotification(wrapped.data)) {
        return wrapped.data;
      }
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
      
      const data = response.data as unknown;
      
      // Backend có thể trả về object trực tiếp hoặc wrapped
      if (isNotification(data)) {
        return data;
      } else if (data && typeof data === 'object' && 'data' in data) {
        const wrapped = data as { data: unknown };
        if (isNotification(wrapped.data)) {
          return wrapped.data;
        }
      }
      throw new Error('Invalid notification response');
    } else {
      // Không có file, gửi JSON bình thường
      const response = await axiosClient.post('/api/notifications/', notificationData);
      const data = response.data as unknown;
      
      if (isNotification(data)) {
        return data;
      } else if (data && typeof data === 'object' && 'data' in data) {
        const wrapped = data as { data: unknown };
        if (isNotification(wrapped.data)) {
          return wrapped.data;
        }
      }
      throw new Error('Invalid notification response');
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
      
      const data = response.data as unknown;
      if (isNotification(data)) {
        return data;
      } else if (data && typeof data === 'object' && 'data' in data) {
        const wrapped = data as { data: unknown };
        if (isNotification(wrapped.data)) {
          return wrapped.data;
        }
      }
      throw new Error('Invalid notification response');
    } else {
      // Không có file, gửi JSON bình thường
      const response = await axiosClient.put(`/api/notifications/${id}`, notificationData);
      const data = response.data as unknown;
      
      if (isNotification(data)) {
        return data;
      } else if (data && typeof data === 'object' && 'data' in data) {
        const wrapped = data as { data: unknown };
        if (isNotification(wrapped.data)) {
          return wrapped.data;
        }
      }
      throw new Error('Invalid notification response');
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
    const data = response.data as unknown;
    
    // Backend có thể trả về object trực tiếp hoặc wrapped
    if (isNotification(data)) {
      return data;
    } else if (data && typeof data === 'object' && 'data' in data) {
      const wrapped = data as { data: unknown };
      if (isNotification(wrapped.data)) {
        return wrapped.data;
      }
    }
    
    throw new Error('Invalid notification response');
  } catch (error: any) {
    console.error('Restore notification error:', error);
    throw new Error(error.response?.data?.message || 'Không thể khôi phục thông báo');
  }
};

