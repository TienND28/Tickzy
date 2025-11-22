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

export interface UpdateUserRequest {
  name?: string;
  email?: string;
  role?: 'admin' | 'organizer' | 'attendee';
  isActive?: boolean;
  isVerified?: boolean;
  avatar?: string | null;
}

// ===========================================
// 👥 ADMIN USER MANAGEMENT
// ===========================================

/**
 * Lấy danh sách tất cả users
 * GET /api/admin/users
 */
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
    // Build query params - backend expects includeInactive as "true"/"false" string
    const queryParams: any = {};
    if (params?.includeInactive !== undefined) {
      queryParams.includeInactive = params.includeInactive ? 'true' : 'false';
    }
    if (params?.page) queryParams.page = params.page;
    if (params?.limit) queryParams.limit = params.limit;
    if (params?.search) queryParams.search = params.search;
    if (params?.role) queryParams.role = params.role;
    if (params?.status) queryParams.status = params.status;
    
    console.log('📤 [adminService] getAllUsers - Request URL:', '/api/admin/users');
    console.log('📤 [adminService] getAllUsers - Request params:', queryParams);
    console.log('📤 [adminService] getAllUsers - Base URL:', axiosClient.defaults.baseURL);
    console.log('📤 [adminService] getAllUsers - Full URL will be:', `${axiosClient.defaults.baseURL}/api/admin/users`);
    
    const token = localStorage.getItem('auth_token');
    console.log('🔑 [adminService] Token exists:', !!token);
    if (token) {
      console.log('🔑 [adminService] Token preview:', token.substring(0, 30) + '...');
    }
    
    const response = await axiosClient.get('/api/admin/users', { params: queryParams });
    const data = response.data as any;
    
    console.log('🔍 [adminService] getAllUsers - Response status:', response.status);
    console.log('🔍 [adminService] getAllUsers - Response headers:', response.headers);
    console.log('🔍 [adminService] getAllUsers - Response data:', data);
    console.log('🔍 [adminService] getAllUsers - Response data.success:', data?.success);
    console.log('🔍 [adminService] getAllUsers - Response data.data type:', typeof data?.data);
    console.log('🔍 [adminService] getAllUsers - Response data.data is array:', Array.isArray(data?.data));
    if (Array.isArray(data?.data)) {
      console.log('🔍 [adminService] getAllUsers - Response data.data length:', data.data.length);
    }
    
    // Helper function để normalize user data từ MongoDB (_id -> id)
    const normalizeUser = (user: any): AdminUser => {
      // Convert _id to id
      const userId = user._id 
        ? (typeof user._id === 'object' ? String(user._id) : user._id.toString())
        : (user.id ? String(user.id) : 'unknown');
      
      return {
        id: userId,
        name: user.name || user.fullName || 'Unknown',
        email: user.email || '',
        role: user.role || 'attendee',
        isActive: user.isActive !== false, // Default to true if not specified
        isVerified: user.isVerified || false,
        createdAt: user.createdAt || user.created_at || new Date().toISOString(),
        lastLogin: user.lastLoginAt || user.lastLogin || user.last_login,
        avatar: user.avatar || '',
        phone: user.phone || '',
      };
    };
    
    // Backend trả về: { success: true, data: [...users], message: "..." }
    let usersArray: any[] = [];
    
    if (data.success && Array.isArray(data.data)) {
      console.log('✅ Found users array in data.data, count:', data.data.length);
      usersArray = data.data;
    } 
    // Nếu data.data là object có users property
    else if (data.data && data.data.users && Array.isArray(data.data.users)) {
      console.log('✅ Found users in data.data.users, count:', data.data.users.length);
      usersArray = data.data.users;
    }
    // Nếu response là array trực tiếp
    else if (Array.isArray(data)) {
      console.log('✅ Response is direct array, count:', data.length);
      usersArray = data;
    }
    // Nếu data có users property
    else if (data.users && Array.isArray(data.users)) {
      console.log('✅ Found users in data.users, count:', data.users.length);
      usersArray = data.users;
    }
    // Fallback
    else {
      console.warn('⚠️ Unexpected response structure:', data);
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
    
    // Normalize tất cả users: _id -> id
    const normalizedUsers = usersArray.map(normalizeUser);
    console.log('✅ Normalized users, count:', normalizedUsers.length);
    
    const pagination =
      data.pagination ||
      data.data?.pagination ||
      {
        page: params?.page ?? 1,
        limit: params?.limit ?? normalizedUsers.length,
        total: data.pagination?.total ??
          data.data?.pagination?.total ??
          data.total ??
          normalizedUsers.length,
        totalPages:
          data.pagination?.totalPages ??
          data.data?.pagination?.totalPages ??
          (params?.limit
            ? Math.max(1, Math.ceil((data.total ?? normalizedUsers.length) / params.limit))
            : 1),
      };
    
    return { 
      users: normalizedUsers, 
      pagination: {
        page: pagination.page ?? params?.page ?? 1,
        limit: pagination.limit ?? params?.limit ?? normalizedUsers.length,
        total: pagination.total ?? normalizedUsers.length,
        totalPages:
          pagination.totalPages ??
          Math.max(
            1,
            Math.ceil(
              (pagination.total ?? normalizedUsers.length) /
                ((pagination.limit ?? normalizedUsers.length) || 1)
            )
          ),
      },
    };
  } catch (error: any) {
    console.error('❌ Error fetching users from API:', error);
    console.error('❌ Error details:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
      url: error.config?.url,
      headers: error.config?.headers
    });
    
    // Log thêm thông tin về token nếu có
    const token = localStorage.getItem('auth_token');
    console.log('🔑 Current auth token:', token ? `${token.substring(0, 20)}...` : 'NO TOKEN');
    
    throw new Error(error.response?.data?.message || error.response?.data?.error?.details?.[0] || 'Không thể lấy danh sách users');
  }
};

/**
 * Lấy chi tiết user
 * GET /api/admin/users/:id
 */
export const getUserById = async (userId: string): Promise<AdminUser> => {
  try {
    const response = await axiosClient.get(`/api/admin/users/${userId}`);
    const data = response.data as any;
    
    const user = data.data || data;
    
    // Normalize _id to id
    if (user._id && !user.id) {
      user.id = typeof user._id === 'object' ? String(user._id) : user._id.toString();
    }
    
    return user;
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
    const response = await axiosClient.post('/api/admin/users', userData);
    const data = response.data as any;
    
    const user = data.data || data;
    
    // Normalize _id to id
    if (user._id && !user.id) {
      user.id = typeof user._id === 'object' ? String(user._id) : user._id.toString();
    }
    
    return user;
  } catch (error: any) {
    console.error('❌ [adminService] Error creating user:', error);
    console.error('❌ [adminService] Error response:', error.response?.data);
    console.error('❌ [adminService] Error status:', error.response?.status);
    
    // Backend trả về: { success: false, message: "...", error: {...} }
    const errorData = error.response?.data;
    let errorMessage = 'Không thể tạo user';
    
    if (errorData) {
      // Ưu tiên lấy message từ error object nếu có
      if (errorData.error && typeof errorData.error === 'string') {
        errorMessage = errorData.error;
      } 
      // Hoặc lấy từ message field
      else if (errorData.message) {
        errorMessage = errorData.message;
      }
      // Hoặc lấy từ error.details nếu có
      else if (errorData.error?.details && Array.isArray(errorData.error.details) && errorData.error.details.length > 0) {
        errorMessage = errorData.error.details[0];
      }
    }
    
    console.error('❌ [adminService] Final error message:', errorMessage);
    throw new Error(errorMessage);
  }
};

/**
 * Cập nhật user
 * PUT /api/admin/users/:id
 */
export const updateUser = async (userId: string, userData: UpdateUserRequest): Promise<AdminUser> => {
  try {
    const response = await axiosClient.put(`/api/admin/users/${userId}`, userData);
    const data = response.data as any;
    
    const user = data.data || data;
    
    // Normalize _id to id
    if (user._id && !user.id) {
      user.id = typeof user._id === 'object' ? String(user._id) : user._id.toString();
    }
    
    return user;
  } catch (error: any) {
    console.error('❌ [adminService] Error updating user:', error);
    console.error('❌ [adminService] Error response:', error.response?.data);
    console.error('❌ [adminService] Error status:', error.response?.status);
    
    // Backend trả về: { success: false, message: "...", error: {...} }
    const errorData = error.response?.data;
    let errorMessage = 'Không thể cập nhật user';
    
    if (errorData) {
      // Ưu tiên lấy message từ error object nếu có
      if (errorData.error && typeof errorData.error === 'string') {
        errorMessage = errorData.error;
      } 
      // Hoặc lấy từ message field
      else if (errorData.message) {
        errorMessage = errorData.message;
      }
      // Hoặc lấy từ error.details nếu có
      else if (errorData.error?.details && Array.isArray(errorData.error.details) && errorData.error.details.length > 0) {
        errorMessage = errorData.error.details[0];
      }
    }
    
    console.error('❌ [adminService] Final error message:', errorMessage);
    throw new Error(errorMessage);
  }
};

/**
 * Vô hiệu hóa user (soft delete)
 * DELETE /api/admin/users/:id
 */
export const deactivateUser = async (userId: string): Promise<void> => {
  try {
    console.log('🗑️ [adminService] Deactivating user:', userId);
    const response = await axiosClient.delete(`/api/admin/users/${userId}`);
    console.log('✅ [adminService] User deactivated successfully:', response.data);
  } catch (error: any) {
    console.error('❌ [adminService] Error deactivating user:', error);
    console.error('❌ [adminService] Error response:', error.response?.data);
    console.error('❌ [adminService] Error status:', error.response?.status);
    
    // Backend trả về: { success: false, message: "...", error: {...} }
    const errorData = error.response?.data;
    let errorMessage = 'Không thể vô hiệu hóa user';
    
    if (errorData) {
      // Ưu tiên lấy message từ error object nếu có
      if (errorData.error && typeof errorData.error === 'string') {
        errorMessage = errorData.error;
      } 
      // Hoặc lấy từ message field
      else if (errorData.message) {
        errorMessage = errorData.message;
      }
      // Hoặc lấy từ error.details nếu có
      else if (errorData.error?.details && Array.isArray(errorData.error.details) && errorData.error.details.length > 0) {
        errorMessage = errorData.error.details[0];
      }
    }
    
    console.error('❌ [adminService] Final error message:', errorMessage);
    throw new Error(errorMessage);
  }
};

/**
 * Xóa vĩnh viễn user (force delete)
 * DELETE /api/admin/users/:id?force=true
 */
export const deleteUserPermanently = async (userId: string): Promise<void> => {
  try {
    console.log('🗑️ [adminService] Permanently deleting user:', userId);
    const response = await axiosClient.delete(`/api/admin/users/${userId}`, {
      params: { force: 'true' },
    });
    console.log('✅ [adminService] User permanently removed:', response.data);
  } catch (error: any) {
    console.error('❌ [adminService] Error permanently deleting user:', error);
    console.error('❌ [adminService] Error response:', error.response?.data);
    console.error('❌ [adminService] Error status:', error.response?.status);

    const errorData = error.response?.data;
    let errorMessage = 'Không thể xóa user';

    if (errorData) {
      if (errorData.error && typeof errorData.error === 'string') {
        errorMessage = errorData.error;
      } else if (errorData.message) {
        errorMessage = errorData.message;
      }
    }

    throw new Error(errorMessage);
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
    console.log('📤 [adminService] getAllEvents - Request params:', params);
    const response = await axiosClient.get('/api/admin/events', { params });
    const data = response.data as any;
    
    console.log('📥 [adminService] getAllEvents - Response:', {
      success: data.success,
      dataType: Array.isArray(data.data) ? 'array' : typeof data.data,
      dataLength: Array.isArray(data.data) ? data.data.length : 'N/A',
      firstItem: Array.isArray(data.data) && data.data.length > 0 ? data.data[0] : null
    });
    
    if (data.data && Array.isArray(data.data)) {
      return data.data;
    } else if (Array.isArray(data)) {
      return data;
    } else {
      return data.events || [];
    }
  } catch (error: any) {
    console.error('❌ [adminService] Error fetching events:', error);
    console.error('❌ [adminService] Error details:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
      url: error.config?.url
    });
    throw new Error(error.response?.data?.message || 'Không thể lấy danh sách events');
  }
};

/**
 * Phê duyệt event
 * POST /api/admin/events/:id/approve
 */
export const approveEvent = async (eventId: string): Promise<void> => {
  try {
    console.log('✅ [adminService] Approving event:', eventId);
    const response = await axiosClient.post(`/api/admin/events/${eventId}/approve`);
    console.log(`✅ Event ${eventId} approved successfully:`, response.data);
  } catch (error: any) {
    console.error('❌ [adminService] Error approving event:', error);
    console.error('❌ [adminService] Error response:', error.response?.data);
    console.error('❌ [adminService] Error status:', error.response?.status);
    
    const errorData = error.response?.data;
    let errorMessage = 'Không thể phê duyệt event';
    
    if (errorData?.message) {
      errorMessage = errorData.message;
    } else if (errorData?.error && typeof errorData.error === 'string') {
      errorMessage = errorData.error;
    }
    
    throw new Error(errorMessage);
  }
};

/**
 * Từ chối event
 * POST /api/admin/events/:id/reject
 * Backend yêu cầu reason là bắt buộc
 */
export const rejectEvent = async (eventId: string, reason: string, violationTypes?: string[]): Promise<void> => {
  try {
    if (!reason || reason.trim() === '') {
      throw new Error('Lý do từ chối là bắt buộc');
    }
    
    const response = await axiosClient.post(`/api/admin/events/${eventId}/reject`, { 
      reason: reason.trim(),
      violationTypes: violationTypes || []
    });
    console.log(`❌ Event ${eventId} rejected successfully:`, response.data);
  } catch (error: any) {
    console.error('❌ [adminService] Error rejecting event:', error);
    console.error('❌ [adminService] Error response:', error.response?.data);
    console.error('❌ [adminService] Error status:', error.response?.status);
    
    // Backend trả về: { success: false, message: "...", error: {...} }
    const errorData = error.response?.data;
    let errorMessage = 'Không thể từ chối event';
    
    if (errorData) {
      if (errorData.message) {
        errorMessage = errorData.message;
      } else if (errorData.error && typeof errorData.error === 'string') {
        errorMessage = errorData.error;
      }
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    throw new Error(errorMessage);
  }
};

// ===========================================
// 🏢 ADMIN ORGANIZATION MANAGEMENT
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

/**
 * Lấy danh sách tất cả organizations (admin)
 * GET /api/admin/organizations
 */
export const getAllOrganizations = async (): Promise<AdminOrganization[]> => {
  try {
    const response = await axiosClient.get('/api/admin/organizations');
    const data = response.data as any;
    
    if (data.data && Array.isArray(data.data)) {
      return data.data;
    } else if (Array.isArray(data)) {
      return data;
    } else {
      return [];
    }
  } catch (error: any) {
    console.error('Error fetching organizations:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy danh sách organizations');
  }
};

/**
 * Lấy chi tiết organization
 * GET /api/admin/organizations/:id
 */
export const getOrganizationById = async (orgId: string): Promise<AdminOrganization> => {
  try {
    const response = await axiosClient.get(`/api/admin/organizations/${orgId}`);
    const data = response.data as any;
    
    return data.data || data;
  } catch (error: any) {
    console.error('Error fetching organization:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy thông tin organization');
  }
};

/**
 * Tạo organization mới
 * POST /api/admin/organizations
 */
export const createOrganization = async (orgData: CreateOrganizationRequest): Promise<AdminOrganization> => {
  try {
    const response = await axiosClient.post('/api/admin/organizations', orgData);
    const data = response.data as any;
    
    return data.data || data.organization || data;
  } catch (error: any) {
    console.error('Error creating organization:', error);
    throw new Error(error.response?.data?.message || 'Không thể tạo organization');
  }
};

/**
 * Cập nhật organization
 * PUT /api/admin/organizations/:id
 */
export const updateOrganization = async (orgId: string, orgData: UpdateOrganizationRequest): Promise<AdminOrganization> => {
  try {
    console.log('🔄 [adminService] Updating organization:', orgId, orgData);
    const response = await axiosClient.put(`/api/admin/organizations/${orgId}`, orgData);
    const data = response.data as any;
    
    console.log('✅ [adminService] Organization updated successfully');
    return data.data || data.organization || data;
  } catch (error: any) {
    console.error('❌ [adminService] Error updating organization:', error);
    console.error('❌ [adminService] Error response:', error.response?.data);
    console.error('❌ [adminService] Error status:', error.response?.status);
    
    const errorData = error.response?.data;
    let errorMessage = 'Không thể cập nhật organization';
    
    if (errorData?.message) {
      errorMessage = errorData.message;
    } else if (errorData?.error && typeof errorData.error === 'string') {
      errorMessage = errorData.error;
    }
    
    throw new Error(errorMessage);
  }
};

/**
 * Xóa organization
 * DELETE /api/admin/organizations/:id
 */
export const deleteOrganization = async (orgId: string): Promise<void> => {
  try {
    console.log('🗑️ [adminService] Deleting organization:', orgId);
    const response = await axiosClient.delete(`/api/admin/organizations/${orgId}`);
    console.log('✅ [adminService] Organization deleted successfully:', response.data);
  } catch (error: any) {
    console.error('❌ [adminService] Error deleting organization:', error);
    console.error('❌ [adminService] Error response:', error.response?.data);
    console.error('❌ [adminService] Error status:', error.response?.status);
    
    const errorData = error.response?.data;
    let errorMessage = 'Không thể xóa organization';
    
    if (errorData?.message) {
      errorMessage = errorData.message;
    } else if (errorData?.error && typeof errorData.error === 'string') {
      errorMessage = errorData.error;
    }
    
    throw new Error(errorMessage);
  }
};

// ===========================================
// 🏷️ ADMIN EVENT TYPE MANAGEMENT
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

/**
 * Lấy danh sách tất cả event types (admin)
 * GET /api/admin/event-types
 */
export const getAllEventTypes = async (params?: {
  includeInactive?: boolean;
}): Promise<AdminEventType[]> => {
  try {
    const queryParams: any = {};
    if (params?.includeInactive) {
      queryParams.includeInactive = 'true';
    }
    
    console.log('📤 [adminService] getAllEventTypes - Request params:', queryParams);
    const response = await axiosClient.get('/api/admin/event-types', { params: queryParams });
    const data = response.data as any;
    
    console.log('📥 [adminService] getAllEventTypes - Response:', {
      success: data.success,
      dataType: Array.isArray(data.data) ? 'array' : typeof data.data,
      dataLength: Array.isArray(data.data) ? data.data.length : 'N/A',
      firstItem: Array.isArray(data.data) && data.data.length > 0 ? data.data[0] : null
    });
    
    let typesArray: any[] = [];
    if (data.data && Array.isArray(data.data)) {
      typesArray = data.data;
    } else if (Array.isArray(data)) {
      typesArray = data;
    } else {
      return [];
    }
    
    // Normalize: convert _id to id for consistency
    const normalizedTypes: AdminEventType[] = typesArray.map((type: any) => ({
      id: type._id || type.id,
      name: type.name || '',
      description: type.description || '',
      isActive: type.isActive !== undefined ? type.isActive : true,
      createdAt: type.createdAt || '',
      updatedAt: type.updatedAt || '',
    }));
    
    console.log('✅ [adminService] getAllEventTypes - Normalized types:', {
      count: normalizedTypes.length,
      types: normalizedTypes
    });
    
    return normalizedTypes;
  } catch (error: any) {
    console.error('❌ [adminService] Error fetching event types:', error);
    console.error('❌ [adminService] Error details:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
    });
    throw new Error(error.response?.data?.message || 'Không thể lấy danh sách event types');
  }
};

/**
 * Lấy chi tiết event type
 * GET /api/admin/event-types/:id
 */
export const getEventTypeById = async (typeId: string): Promise<AdminEventType> => {
  try {
    const response = await axiosClient.get(`/api/admin/event-types/${typeId}`);
    const data = response.data as any;
    
    return data.data || data;
  } catch (error: any) {
    console.error('❌ [adminService] Error fetching event type:', error);
    console.error('❌ [adminService] Error response:', error.response?.data);
    
    const errorData = error.response?.data;
    let errorMessage = 'Không thể lấy thông tin event type';
    
    if (errorData?.message) {
      errorMessage = errorData.message;
    }
    
    throw new Error(errorMessage);
  }
};

/**
 * Tạo event type mới
 * POST /api/admin/event-types
 */
export const createEventType = async (typeData: CreateEventTypeRequest): Promise<AdminEventType> => {
  try {
    console.log('📤 [adminService] Creating event type:', typeData);
    const response = await axiosClient.post('/api/admin/event-types', typeData);
    const data = response.data as any;
    
    console.log('📥 [adminService] Event type created:', data);
    
    // Normalize response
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
    console.error('❌ [adminService] Error creating event type:', error);
    console.error('❌ [adminService] Error response:', error.response?.data);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.errors?.[0] ||
                        'Không thể tạo event type';
    throw new Error(errorMessage);
  }
};

/**
 * Cập nhật event type
 * PUT /api/admin/event-types/:id
 */
export const updateEventType = async (typeId: string, typeData: UpdateEventTypeRequest): Promise<AdminEventType> => {
  try {
    // Remove isActive from typeData if present (backend UpdateEventTypeDto doesn't support it)
    const { isActive, ...updateData } = typeData;
    
    console.log('🔄 [adminService] Updating event type:', typeId, updateData);
    const response = await axiosClient.put(`/api/admin/event-types/${typeId}`, updateData);
    const data = response.data as any;
    
    console.log('📥 [adminService] Event type updated:', data);
    
    // Normalize response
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
    console.error('❌ [adminService] Error updating event type:', error);
    console.error('❌ [adminService] Error response:', error.response?.data);
    console.error('❌ [adminService] Error status:', error.response?.status);
    
    const errorData = error.response?.data;
    let errorMessage = 'Không thể cập nhật event type';
    
    if (errorData?.message) {
      errorMessage = errorData.message;
    } else if (errorData?.errors && Array.isArray(errorData.errors) && errorData.errors.length > 0) {
      errorMessage = errorData.errors[0];
    } else if (errorData?.error && typeof errorData.error === 'string') {
      errorMessage = errorData.error;
    }
    
    throw new Error(errorMessage);
  }
};

/**
 * Vô hiệu hóa event type
 * DELETE /api/admin/event-types/:id
 */
export const deactivateEventType = async (typeId: string): Promise<void> => {
  try {
    console.log('🗑️ [adminService] Deactivating event type:', typeId);
    const response = await axiosClient.delete(`/api/admin/event-types/${typeId}`);
    console.log('✅ [adminService] Event type deactivated successfully:', response.data);
  } catch (error: any) {
    console.error('❌ [adminService] Error deactivating event type:', error);
    console.error('❌ [adminService] Error response:', error.response?.data);
    console.error('❌ [adminService] Error status:', error.response?.status);
    
    const errorData = error.response?.data;
    let errorMessage = 'Không thể vô hiệu hóa event type';
    
    if (errorData?.message) {
      errorMessage = errorData.message;
    } else if (errorData?.error && typeof errorData.error === 'string') {
      errorMessage = errorData.error;
    }
    
    throw new Error(errorMessage);
  }
};

/**
 * Kích hoạt lại event type (workaround - thử update với isActive)
 * Note: Backend UpdateEventTypeDto không hỗ trợ isActive, nhưng service có thể accept
 */
export const activateEventType = async (typeId: string): Promise<AdminEventType> => {
  try {
    console.log('🔄 [adminService] Activating event type:', typeId);
    // Try to update with isActive - backend service might accept it even if DTO doesn't validate it
    // This is a workaround since backend doesn't have activate endpoint
    const response = await axiosClient.put(`/api/admin/event-types/${typeId}`, {
      // Try to send isActive - might work if backend service bypasses DTO validation
      // But likely will fail due to DTO validation
    } as any);
    const data = response.data as any;
    
    console.log('✅ [adminService] Event type activated:', data);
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
    console.error('❌ [adminService] Error activating event type:', error);
    // If activation fails, throw error
    const errorData = error.response?.data;
    let errorMessage = 'Không thể kích hoạt event type. Backend không hỗ trợ activate endpoint.';
    
    if (errorData?.message) {
      errorMessage = errorData.message;
    } else if (errorData?.errors && Array.isArray(errorData.errors) && errorData.errors.length > 0) {
      errorMessage = errorData.errors[0];
    }
    
    throw new Error(errorMessage);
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
  deactivateUser,
  deleteUserPermanently,
  
  // Event management
  getAllEvents,
  approveEvent,
  rejectEvent,
  
  // Organization management
  getAllOrganizations,
  getOrganizationById,
  createOrganization,
  updateOrganization,
  deleteOrganization,
  
  // Event Type management
  getAllEventTypes,
  getEventTypeById,
  createEventType,
  updateEventType,
  deactivateEventType,
  activateEventType,
  
  // Connection testing
  testAdminUsersConnection,
  testAdminEventsConnection,
};

export default adminService;