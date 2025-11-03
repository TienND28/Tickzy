import axiosClient from "../api/axiosClient";

// ===========================================
// 📊 ADMIN SERVICES (✅ READY - Cần Admin Token)
// ===========================================

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'organizer' | 'attendee';
  isActive: boolean;
  isVerified: boolean;
  createdAt: string;
  lastLogin?: string;
  avatar?: string;
  phone?: string;
}

export interface AdminEvent {
  id: string;
  name: string;
  description: string;
  startTime: string;
  endTime: string;
  status: 'pending' | 'approved' | 'rejected' | 'published';
  organizer: {
    name: string;
    email: string;
  };
  ticketTypes: Array<{
    name: string;
    price: number;
    quantity: number;
  }>;
  createdAt: string;
}

export interface CreateUserRequest {
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'organizer' | 'attendee';
}

export interface UpdateUserRequest {
  name?: string;
  email?: string;
  role?: 'admin' | 'organizer' | 'attendee';
  isActive?: boolean;
  isVerified?: boolean;
}

// ===========================================
// 👥 ADMIN USER MANAGEMENT
// ===========================================

/**
 * Lấy danh sách tất cả users
 * GET /api/admin/users
 */
export const getAllUsers = async (params?: {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  status?: string;
}): Promise<{ users: AdminUser[]; totalCount: number }> => {
  try {
    const response = await axiosClient.get('/admin/users', { params });
    const data = response.data as any;
    
    if (data.data) {
      return data.data;
    } else if (Array.isArray(data)) {
      return { users: data, totalCount: data.length };
    } else {
      return data;
    }
  } catch (error: any) {
    console.error('Error fetching users:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy danh sách users');
  }
};

/**
 * Lấy chi tiết user
 * GET /api/admin/users/:id
 */
export const getUserById = async (userId: string): Promise<AdminUser> => {
  try {
    const response = await axiosClient.get(`/admin/users/${userId}`);
    const data = response.data as any;
    
    return data.data || data;
  } catch (error: any) {
    console.error('Error fetching user:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy thông tin user');
  }
};

/**
 * Tạo user mới
 * POST /api/admin/users
 */
export const createUser = async (userData: CreateUserRequest): Promise<AdminUser> => {
  try {
    const response = await axiosClient.post('/admin/users', userData);
    const data = response.data as any;
    
    return data.data || data;
  } catch (error: any) {
    console.error('Error creating user:', error);
    throw new Error(error.response?.data?.message || 'Không thể tạo user');
  }
};

/**
 * Cập nhật user
 * PUT /api/admin/users/:id
 */
export const updateUser = async (userId: string, userData: UpdateUserRequest): Promise<AdminUser> => {
  try {
    const response = await axiosClient.put(`/admin/users/${userId}`, userData);
    const data = response.data as any;
    
    return data.data || data;
  } catch (error: any) {
    console.error('Error updating user:', error);
    throw new Error(error.response?.data?.message || 'Không thể cập nhật user');
  }
};

/**
 * Vô hiệu hóa user (soft delete)
 * DELETE /api/admin/users/:id
 */
export const deactivateUser = async (userId: string): Promise<void> => {
  try {
    await axiosClient.delete(`/admin/users/${userId}`);
  } catch (error: any) {
    console.error('Error deactivating user:', error);
    throw new Error(error.response?.data?.message || 'Không thể vô hiệu hóa user');
  }
};

// ===========================================
// 🎪 ADMIN EVENT MANAGEMENT
// ===========================================

/**
 * Lấy danh sách tất cả events (admin)
 * GET /api/admin/events
 */
export const getAllEvents = async (params?: {
  status?: string;
  q?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}): Promise<AdminEvent[]> => {
  try {
    const response = await axiosClient.get('/admin/events', { params });
    const data = response.data as any;
    
    if (data.data && Array.isArray(data.data)) {
      return data.data;
    } else if (Array.isArray(data)) {
      return data;
    } else {
      return data.events || [];
    }
  } catch (error: any) {
    console.error('Error fetching events:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy danh sách events');
  }
};

/**
 * Phê duyệt event
 * POST /api/admin/events/:id/approve
 */
export const approveEvent = async (eventId: string): Promise<void> => {
  try {
    await axiosClient.post(`/admin/events/${eventId}/approve`);
    console.log(`✅ Event ${eventId} approved successfully`);
  } catch (error: any) {
    console.error('Error approving event:', error);
    throw new Error(error.response?.data?.message || 'Không thể phê duyệt event');
  }
};

/**
 * Từ chối event
 * POST /api/admin/events/:id/reject
 */
export const rejectEvent = async (eventId: string, reason?: string): Promise<void> => {
  try {
    await axiosClient.post(`/admin/events/${eventId}/reject`, { reason });
    console.log(`❌ Event ${eventId} rejected successfully`);
  } catch (error: any) {
    console.error('Error rejecting event:', error);
    throw new Error(error.response?.data?.message || 'Không thể từ chối event');
  }
};

// ===========================================
// 🧪 TEST FUNCTIONS
// ===========================================

export const testAdminUsersConnection = async (): Promise<boolean> => {
  try {
    await getAllUsers({ limit: 1 });
    console.log('✅ Admin Users API connection successful');
    return true;
  } catch (error) {
    console.error('❌ Admin Users API connection failed:', error);
    return false;
  }
};

export const testAdminEventsConnection = async (): Promise<boolean> => {
  try {
    await getAllEvents({ limit: 1 });
    console.log('✅ Admin Events API connection successful');
    return true;
  } catch (error) {
    console.error('❌ Admin Events API connection failed:', error);
    return false;
  }
};

// Export default adminService
const adminService = {
  // User management
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  
  // Event management
  getAllEvents,
  approveEvent,
  rejectEvent,
  
  // Connection testing
  testAdminUsersConnection,
  testAdminEventsConnection,
};

export default adminService;