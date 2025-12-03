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
  isActive?: boolean;
  isVerified?: boolean;
  avatar?: string | null;
}

// 🔥 UPDATE: Thêm kiểu File vào avatar để support upload
export interface UpdateUserRequest {
  name?: string;
  email?: string;
  role?: 'admin' | 'organizer' | 'attendee';
  isActive?: boolean;
  isVerified?: boolean;
  avatar?: string | null | File; 
}

// ===========================================
// 👥 ADMIN USER MANAGEMENT
// ===========================================

export interface AdminUsersResponse {
  users: AdminUser[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const getAllUsers = async (params?: {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  status?: string;
  includeInactive?: boolean;
}): Promise<AdminUsersResponse> => {
  try {
    const queryParams: any = {};
    if (params?.includeInactive !== undefined) {
      queryParams.includeInactive = params.includeInactive ? 'true' : 'false';
    }
    if (params?.page) queryParams.page = params.page;
    if (params?.limit) queryParams.limit = params.limit;
    if (params?.search) queryParams.search = params.search;
    if (params?.role) queryParams.role = params.role;
    if (params?.status) queryParams.status = params.status;
    
    console.log('📤 [adminService] getAllUsers - Request params:', queryParams);
    
    const response = await axiosClient.get('/api/admin/users', { params: queryParams });
    const data = response.data as any;
    
    const normalizeUser = (user: any): AdminUser => {
      const userId = user._id 
        ? (typeof user._id === 'object' ? String(user._id) : user._id.toString())
        : (user.id ? String(user.id) : 'unknown');
      
      return {
        id: userId,
        name: user.name || user.fullName || 'Unknown',
        email: user.email || '',
        role: user.role || 'attendee',
        isActive: user.isActive !== false,
        isVerified: user.isVerified || false,
        createdAt: user.createdAt || user.created_at || new Date().toISOString(),
        lastLogin: user.lastLoginAt || user.lastLogin || user.last_login,
        avatar: user.avatar || '',
        phone: user.phone || '',
      };
    };
    
    let usersArray: any[] = [];
    
    if (data.success && Array.isArray(data.data)) {
      usersArray = data.data;
    } else if (data.data && data.data.users && Array.isArray(data.data.users)) {
      usersArray = data.data.users;
    } else if (Array.isArray(data)) {
      usersArray = data;
    } else if (data.users && Array.isArray(data.users)) {
      usersArray = data.users;
    } else {
      return { 
        users: [], 
        pagination: {
          page: params?.page ?? 1,
          limit: params?.limit ?? 0,
          total: 0,
          totalPages: 1,
        }
      };
    }
    
    const normalizedUsers = usersArray.map(normalizeUser);
    
    const pagination =
      data.pagination ||
      data.data?.pagination ||
      {
        page: params?.page ?? 1,
        limit: params?.limit ?? normalizedUsers.length,
        total: data.pagination?.total ?? normalizedUsers.length,
        totalPages: data.pagination?.totalPages ?? 1,
      };
    
    return { 
      users: normalizedUsers, 
      pagination: {
        page: pagination.page ?? params?.page ?? 1,
        limit: pagination.limit ?? params?.limit ?? normalizedUsers.length,
        total: pagination.total ?? normalizedUsers.length,
        totalPages: pagination.totalPages ?? 1,
      },
    };
  } catch (error: any) {
    console.error('❌ Error fetching users from API:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy danh sách users');
  }
};

export const getUserById = async (userId: string): Promise<AdminUser> => {
  try {
    const response = await axiosClient.get(`/api/admin/users/${userId}`);
    const data = response.data as any;
    const user = data.data || data;
    if (user._id && !user.id) {
      user.id = typeof user._id === 'object' ? String(user._id) : user._id.toString();
    }
    return user;
  } catch (error: any) {
    console.error('Error fetching user:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy thông tin user');
  }
};

export const createUser = async (userData: CreateUserRequest): Promise<AdminUser> => {
  try {
    const response = await axiosClient.post('/api/admin/users', userData);
    const data = response.data as any;
    const user = data.data || data;
    if (user._id && !user.id) {
      user.id = typeof user._id === 'object' ? String(user._id) : user._id.toString();
    }
    return user;
  } catch (error: any) {
    console.error('❌ [adminService] Error creating user:', error);
    throw new Error(error.response?.data?.message || 'Không thể tạo user');
  }
};

// 🔥 UPDATE: Hàm update user chuyển sang dùng FormData để support upload ảnh và đúng format backend
export const updateUser = async (userId: string, userData: UpdateUserRequest): Promise<AdminUser> => {
  try {
    // Chuyển đổi data sang FormData
    const formData = new FormData();
    
    if (userData.name) formData.append('name', userData.name);
    // Lưu ý: Nếu backend cho phép sửa email thì bỏ comment dòng dưới
    if (userData.email) formData.append('email', userData.email); 
    if (userData.role) formData.append('role', userData.role);
    
    if (userData.isActive !== undefined) {
      formData.append('isActive', String(userData.isActive));
    }
    
    // Chỉ gửi avatar nếu nó là File (người dùng chọn ảnh mới)
    if (userData.avatar && userData.avatar instanceof File) {
      formData.append('avatar', userData.avatar);
    }

    // Gửi request với header multipart/form-data
    const response = await axiosClient.put(`/api/admin/users/${userId}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    const data = response.data as any;
    const user = data.data || data;
    
    if (user._id && !user.id) {
      user.id = typeof user._id === 'object' ? String(user._id) : user._id.toString();
    }
    
    return user;
  } catch (error: any) {
    console.error('❌ [adminService] Error updating user:', error);
    throw new Error(error.response?.data?.message || 'Không thể cập nhật user');
  }
};

export const deactivateUser = async (userId: string): Promise<void> => {
  try {
    console.log('🗑️ [adminService] Deactivating user:', userId);
    await axiosClient.delete(`/api/admin/users/${userId}`);
  } catch (error: any) {
    console.error('❌ [adminService] Error deactivating user:', error);
    throw new Error(error.response?.data?.message || 'Không thể vô hiệu hóa user');
  }
};

export const deleteUserPermanently = async (userId: string): Promise<void> => {
  try {
    console.log('🗑️ [adminService] Permanently deleting user:', userId);
    await axiosClient.delete(`/api/admin/users/${userId}`, {
      params: { force: 'true' },
    });
  } catch (error: any) {
    console.error('❌ [adminService] Error permanently deleting user:', error);
    throw new Error(error.response?.data?.message || 'Không thể xóa user');
  }
};

// ===========================================
// 🎪 ADMIN EVENT MANAGEMENT (Giữ nguyên)
// ===========================================

export const getAllEvents = async (params?: {
  status?: string;
  q?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}): Promise<AdminEvent[]> => {
  try {
    const response = await axiosClient.get('/api/admin/events', { params });
    const data = response.data as any;
    if (data.data && Array.isArray(data.data)) return data.data;
    else if (Array.isArray(data)) return data;
    else return data.events || [];
  } catch (error: any) {
    console.error('❌ [adminService] Error fetching events:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy danh sách events');
  }
};

export const approveEvent = async (eventId: string): Promise<void> => {
  try {
    const response = await axiosClient.post(`/api/admin/events/${eventId}/approve`);
    
    // Check if response indicates success (status 200-299)
    if (response.status >= 200 && response.status < 300) {
      // Even if there's a warning message in the response, if status is success, consider it approved
      return;
    }
    
    // If status is not in success range, throw error
    const responseData = response.data as any;
    throw new Error(responseData?.message || 'Không thể phê duyệt event');
  } catch (error: any) {
    // If error has status 200-299, it might still be successful
    if (error.response?.status >= 200 && error.response?.status < 300) {
      console.log('⚠️ [adminService] Approval succeeded with warning message');
      return; // Consider it successful
    }
    
    console.error('❌ [adminService] Error approving event:', error);
    const errorData = error.response?.data as any;
    throw new Error(errorData?.message || error.message || 'Không thể phê duyệt event');
  }
};

export const rejectEvent = async (eventId: string, reason: string, violationTypes?: string[]): Promise<void> => {
  try {
    if (!reason || reason.trim() === '') throw new Error('Lý do từ chối là bắt buộc');
    await axiosClient.post(`/api/admin/events/${eventId}/reject`, { 
      reason: reason.trim(),
      violationTypes: violationTypes || []
    });
  } catch (error: any) {
    console.error('❌ [adminService] Error rejecting event:', error);
    throw new Error(error.response?.data?.message || error.message || 'Không thể từ chối event');
  }
};

// ===========================================
// 🏢 ADMIN ORGANIZATION MANAGEMENT (Giữ nguyên)
// ===========================================

export interface AdminOrganization {
  id: string;
  name: string;
  description?: string;
  logo?: string;
  website?: string;
  email?: string;
  phone?: string;
  address?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  owner?: {
    id: string;
    name: string;
    email: string;
  };
}

export interface CreateOrganizationRequest {
  name: string;
  description?: string;
  website?: string;
  email?: string;
  phone?: string;
  address?: string;
}

export interface UpdateOrganizationRequest {
  name?: string;
  description?: string;
  website?: string;
  email?: string;
  phone?: string;
  address?: string;
  isActive?: boolean;
}

export const getAllOrganizations = async (): Promise<AdminOrganization[]> => {
  try {
    const response = await axiosClient.get('/api/admin/organizations');
    const data = response.data as any;
    if (data.data && Array.isArray(data.data)) return data.data;
    else if (Array.isArray(data)) return data;
    else return [];
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Không thể lấy danh sách organizations');
  }
};

export const getOrganizationById = async (orgId: string): Promise<AdminOrganization> => {
  try {
    const response = await axiosClient.get(`/api/admin/organizations/${orgId}`);
    const data = response.data as any;
    return data.data || data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Không thể lấy thông tin organization');
  }
};

export const createOrganization = async (orgData: CreateOrganizationRequest): Promise<AdminOrganization> => {
  try {
    const response = await axiosClient.post('/api/admin/organizations', orgData);
    const data = response.data as any;
    return data.data || data.organization || data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Không thể tạo organization');
  }
};

export const updateOrganization = async (orgId: string, orgData: UpdateOrganizationRequest): Promise<AdminOrganization> => {
  try {
    const response = await axiosClient.put(`/api/admin/organizations/${orgId}`, orgData);
    const data = response.data as any;
    return data.data || data.organization || data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Không thể cập nhật organization');
  }
};

export const deleteOrganization = async (orgId: string): Promise<void> => {
  try {
    await axiosClient.delete(`/api/admin/organizations/${orgId}`);
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Không thể xóa organization');
  }
};

// ===========================================
// 🏷️ ADMIN EVENT TYPE MANAGEMENT (Giữ nguyên)
// ===========================================

export interface AdminEventType {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEventTypeRequest {
  name: string;
  description?: string;
}

export interface UpdateEventTypeRequest {
  name?: string;
  description?: string;
  isActive?: boolean;
}

export const getAllEventTypes = async (params?: { includeInactive?: boolean }): Promise<AdminEventType[]> => {
  try {
    const queryParams: any = {};
    if (params?.includeInactive) queryParams.includeInactive = 'true';
    const response = await axiosClient.get('/api/admin/event-types', { params: queryParams });
    const data = response.data as any;
    
    let typesArray: any[] = [];
    if (data.data && Array.isArray(data.data)) typesArray = data.data;
    else if (Array.isArray(data)) typesArray = data;
    else return [];
    
    return typesArray.map((type: any) => ({
      id: type._id || type.id,
      name: type.name || '',
      description: type.description || '',
      isActive: type.isActive !== undefined ? type.isActive : true,
      createdAt: type.createdAt || '',
      updatedAt: type.updatedAt || '',
    }));
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Không thể lấy danh sách event types');
  }
};

export const getEventTypeById = async (typeId: string): Promise<AdminEventType> => {
  try {
    const response = await axiosClient.get(`/api/admin/event-types/${typeId}`);
    const data = response.data as any;
    return data.data || data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Không thể lấy thông tin event type');
  }
};

export const createEventType = async (typeData: CreateEventTypeRequest): Promise<AdminEventType> => {
  try {
    const response = await axiosClient.post('/api/admin/event-types', typeData);
    const data = response.data as any;
    const created = data.data || data;
    return {
      id: created._id || created.id,
      name: created.name || '',
      description: created.description || '',
      isActive: created.isActive !== undefined ? created.isActive : true,
      createdAt: created.createdAt || '',
      updatedAt: created.updatedAt || '',
    };
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Không thể tạo event type');
  }
};

export const updateEventType = async (typeId: string, typeData: UpdateEventTypeRequest): Promise<AdminEventType> => {
  try {
    const { isActive, ...updateData } = typeData;
    const response = await axiosClient.put(`/api/admin/event-types/${typeId}`, updateData);
    const data = response.data as any;
    const updated = data.data || data;
    return {
      id: updated._id || updated.id || typeId,
      name: updated.name || '',
      description: updated.description || '',
      isActive: updated.isActive !== undefined ? updated.isActive : true,
      createdAt: updated.createdAt || '',
      updatedAt: updated.updatedAt || '',
    };
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Không thể cập nhật event type');
  }
};

export const deactivateEventType = async (typeId: string): Promise<void> => {
  try {
    await axiosClient.delete(`/api/admin/event-types/${typeId}`);
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Không thể vô hiệu hóa event type');
  }
};

export const activateEventType = async (typeId: string): Promise<AdminEventType> => {
  try {
    const response = await axiosClient.put(`/api/admin/event-types/${typeId}`, { isActive: true });
    const data = response.data as any;
    const updated = data.data || data;
    return {
      id: updated._id || updated.id || typeId,
      name: updated.name || '',
      description: updated.description || '',
      isActive: updated.isActive !== undefined ? updated.isActive : true,
      createdAt: updated.createdAt || '',
      updatedAt: updated.updatedAt || '',
    };
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Không thể kích hoạt event type');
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

const adminService = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deactivateUser,
  deleteUserPermanently,
  getAllEvents,
  approveEvent,
  rejectEvent,
  getAllOrganizations,
  getOrganizationById,
  createOrganization,
  updateOrganization,
  deleteOrganization,
  getAllEventTypes,
  getEventTypeById,
  createEventType,
  updateEventType,
  deactivateEventType,
  activateEventType,
  testAdminUsersConnection,
  testAdminEventsConnection,
};

export default adminService;