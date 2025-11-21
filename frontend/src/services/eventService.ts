import axiosClient from '../api/axiosClient';

// Types
export interface Event {
  _id: string;
  title: string;
  description: string;
  date: string;
  venue: string;
  organizer: string;
  status: 'pending' | 'approved' | 'rejected';
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEventData {
  title: string;
  description: string;
  date: string;
  venue: string;
  imageUrl?: string;
}

export interface UpdateEventData extends Partial<CreateEventData> {}

/**
 * Event Service - Kết nối với backend event APIs
 * Backend routes: 
 * - GET/POST /api/events (public events, organizer events dùng chung endpoint này)
 * - Admin: GET/POST /api/admin/events/:id (approve/reject)
 * - Organizer: Sử dụng /api/events với protectRoute (backend sẽ filter theo user hiện tại)
 */

/**
 * Lấy danh sách events công khai - ✅ BACKEND CÓ SẴN
 * GET /api/events
 * 
 * Lưu ý: Endpoint này trả về published events (public)
 * Để lấy events của organizer, dùng getOrganizerEvents() (cùng endpoint nhưng có token)
 */
export const getPublicEvents = async (): Promise<Event[]> => {
  try {
    const response = await axiosClient.get('/api/events');
    const data = response.data as any;
    
    // Backend có thể trả về { status: true, data: [...] } hoặc { success: true, data: [...] }
    if (data.data && Array.isArray(data.data)) {
      return data.data;
    } else if (data.events && Array.isArray(data.events)) {
      return data.events;
    } else if (Array.isArray(data)) {
      return data;
    }
    
    return [];
  } catch (error: any) {
    console.error('Get public events error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể lấy danh sách sự kiện';
    throw new Error(errorMessage);
  }
};

/**
 * Tìm kiếm events - ✅ BACKEND CÓ SẴN
 * GET /api/events/search?q=...
 */
export const searchEvents = async (params?: {
  q?: string;
  category?: string;
  location?: string;
  date?: string;
}): Promise<Event[]> => {
  try {
    const response = await axiosClient.get('/api/events/search', { params });
    const data = response.data as any;
    
    // Backend có thể trả về { status: true, data: [...] } hoặc { success: true, data: [...] }
    if (data.data && Array.isArray(data.data)) {
      return data.data;
    } else if (data.events && Array.isArray(data.events)) {
      return data.events;
    } else if (Array.isArray(data)) {
      return data;
    }
    
    return [];
  } catch (error: any) {
    console.error('Search events error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể tìm kiếm sự kiện';
    throw new Error(errorMessage);
  }
};

/**
 * Tạo event mới - ✅ BACKEND CÓ SẴN
 * POST /api/events (với protectRoute, chỉ organizer/admin mới tạo được)
 * 
 * Lưu ý: Đây là alias của createOrganizerEvent, giữ lại để tương thích
 */
export const createEvent = async (eventData: CreateEventData | FormData): Promise<Event> => {
  try {
    const isFormData = eventData instanceof FormData;
    const config = isFormData ? {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    } : {};
    
    const response = await axiosClient.post('/api/events', eventData, config);
    const data = response.data as any;
    
    // Backend có thể trả về { status: true, data: {...} } hoặc { success: true, data: {...} }
    return data.data || data.event || data;
  } catch (error: any) {
    console.error('Create event error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể tạo sự kiện';
    throw new Error(errorMessage);
  }
};

// ======================== ORGANIZER EVENT MANAGEMENT ========================

/**
 * Lấy events của organizer - ✅ BACKEND CÓ SẴN  
 * GET /api/events (với protectRoute, backend sẽ filter theo organizer hiện tại)
 * 
 * Lưu ý: Backend không có route riêng /api/organizer/events
 * Sử dụng /api/events với token, backend sẽ tự động filter theo user role
 */
export const getOrganizerEvents = async (): Promise<Event[]> => {
  try {
    // Backend sẽ filter events theo organizer hiện tại dựa trên token
    const response = await axiosClient.get('/api/events');
    const data = response.data as any;
    
    // Backend có thể trả về { status: true, data: [...] } hoặc { success: true, data: [...] }
    if (data.data && Array.isArray(data.data)) {
      return data.data;
    } else if (data.events && Array.isArray(data.events)) {
      return data.events;
    } else if (Array.isArray(data)) {
      return data;
    }
    
    return [];
  } catch (error: any) {
    console.error('Get organizer events error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể lấy danh sách sự kiện của bạn';
    throw new Error(errorMessage);
  }
};

/**
 * Tạo event mới cho organizer - ✅ BACKEND CÓ SẴN
 * POST /api/events (với protectRoute, chỉ organizer/admin mới tạo được)
 * 
 * Lưu ý: Backend sẽ tự động gán organizerId từ token
 */
export const createOrganizerEvent = async (eventData: CreateEventData): Promise<Event> => {
  try {
    const response = await axiosClient.post('/api/events', eventData);
    const data = response.data as any;
    
    // Backend có thể trả về { status: true, data: {...} } hoặc { success: true, data: {...} }
    return data.data || data.event || data;
  } catch (error: any) {
    console.error('Create organizer event error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể tạo sự kiện';
    throw new Error(errorMessage);
  }
};


/**
 * Cập nhật event của organizer - ✅ BACKEND CÓ SẴN
 * PUT /api/events/:id (với protectRoute, chỉ owner mới update được)
 */
export const updateOrganizerEvent = async (eventId: string, eventData: UpdateEventData): Promise<Event> => {
  try {
    const response = await axiosClient.put(`/api/events/${eventId}`, eventData);
    const data = response.data as any;
    
    // Backend có thể trả về { status: true, data: {...} } hoặc { success: true, data: {...} }
    return data.data || data.event || data;
  } catch (error: any) {
    console.error('Update organizer event error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể cập nhật sự kiện';
    throw new Error(errorMessage);
  }
};

/**
 * Xóa event của organizer - ✅ BACKEND CÓ SẴN
 * DELETE /api/events/:id (với protectRoute, chỉ owner mới xóa được)
 */
export const deleteOrganizerEvent = async (eventId: string): Promise<void> => {
  try {
    await axiosClient.delete(`/api/events/${eventId}`);
  } catch (error: any) {
    console.error('Delete organizer event error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể xóa sự kiện';
    throw new Error(errorMessage);
  }
};

/**
 * Lấy chi tiết event của organizer - ✅ BACKEND CÓ SẴN
 * GET /api/events/:id (public endpoint, nhưng có thể filter theo organizer nếu cần)
 */
export const getOrganizerEventById = async (eventId: string): Promise<Event> => {
  try {
    const response = await axiosClient.get(`/api/events/${eventId}`);
    const data = response.data as any;
    
    // Backend có thể trả về { status: true, data: {...} } hoặc { success: true, data: {...} }
    return data.data || data.event || data;
  } catch (error: any) {
    console.error('Get organizer event by id error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể lấy chi tiết sự kiện';
    throw new Error(errorMessage);
  }
};

// ======================== ADMIN EVENT MANAGEMENT ========================

/**
 * Admin lấy tất cả events - ✅ BACKEND CÓ SẴN
 * GET /api/admin/events?status=&q=&startDate=&endDate=&page=&limit=
 * 
 * Lưu ý: Backend trả về events kèm approval data (aggregate từ EventApproval collection)
 */
export const getAdminEvents = async (params?: {
  status?: string;
  q?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}): Promise<Event[]> => {
  try {
    const response = await axiosClient.get('/api/admin/events', { params });
    const data = response.data as any;
    
    // Backend trả về { success: true, data: [...] } với events kèm approval info
    if (data.data && Array.isArray(data.data)) {
      return data.data;
    } else if (data.events && Array.isArray(data.events)) {
      return data.events;
    } else if (Array.isArray(data)) {
      return data;
    }
    
    return [];
  } catch (error: any) {
    console.error('Get admin events error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể lấy danh sách sự kiện';
    throw new Error(errorMessage);
  }
};

/**
 * Admin tạo event mới - ✅ BACKEND CÓ SẴN
 * POST /api/events (admin có quyền tạo event, sẽ tự động publish)
 */
export const createAdminEvent = async (eventData: any): Promise<any> => {
  try {
    console.log('📤 [eventService] Creating admin event:', eventData);
    const response = await axiosClient.post('/api/events', eventData);
    const data = response.data as any;
    
    console.log('📥 [eventService] Event created:', data);
    return data.data || data.event || data;
  } catch (error: any) {
    console.error('❌ [eventService] Create admin event error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        error.response?.data?.details ||
                        'Không thể tạo sự kiện';
    throw new Error(errorMessage);
  }
};

/**
 * Admin cập nhật event - ✅ BACKEND CÓ SẴN
 * PUT /api/events/:id
 */
export const updateAdminEvent = async (eventId: string, eventData: any): Promise<any> => {
  try {
    console.log('📤 [eventService] Updating admin event:', eventId, eventData);
    const response = await axiosClient.put(`/api/events/${eventId}`, eventData);
    const data = response.data as any;
    
    console.log('📥 [eventService] Event updated:', data);
    return data.data || data.event || data;
  } catch (error: any) {
    console.error('❌ [eventService] Update admin event error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        error.response?.data?.details ||
                        'Không thể cập nhật sự kiện';
    throw new Error(errorMessage);
  }
};

/**
 * Admin xóa event - ✅ BACKEND CÓ SẴN
 * DELETE /api/events/:id
 */
export const deleteAdminEvent = async (eventId: string): Promise<void> => {
  try {
    console.log('📤 [eventService] Deleting admin event:', eventId);
    await axiosClient.delete(`/api/events/${eventId}`);
    console.log('✅ [eventService] Event deleted successfully');
  } catch (error: any) {
    console.error('❌ [eventService] Delete admin event error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể xóa sự kiện';
    throw new Error(errorMessage);
  }
};

/**
 * Admin phê duyệt event - ✅ BACKEND CÓ SẴN
 * POST /api/admin/events/:id/approve
 * 
 * Lưu ý: Backend sử dụng POST /approve thay vì PUT với status
 */
export const approveEvent = async (eventId: string): Promise<Event> => {
  try {
    const response = await axiosClient.post(`/api/admin/events/${eventId}/approve`);
    const data = response.data as any;
    
    // Backend trả về { success: true, data: { event, approval } }
    return data.data?.event || data.data || data.event || data;
  } catch (error: any) {
    console.error('Approve event error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể phê duyệt sự kiện';
    throw new Error(errorMessage);
  }
};

/**
 * Admin từ chối event - ✅ BACKEND CÓ SẴN
 * POST /api/admin/events/:id/reject
 * 
 * Lưu ý: Backend yêu cầu reason là bắt buộc
 */
export const rejectEvent = async (eventId: string, reason?: string, violationTypes?: string[]): Promise<Event> => {
  try {
    if (!reason || reason.trim() === '') {
      throw new Error('Lý do từ chối là bắt buộc');
    }
    
    const response = await axiosClient.post(`/api/admin/events/${eventId}/reject`, { 
      reason: reason.trim(),
      violationTypes: violationTypes || []
    });
    const data = response.data as any;
    
    // Backend trả về { success: true, data: { approval } }
    return data.data?.event || data.data || data.event || data;
  } catch (error: any) {
    console.error('Reject event error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        error.message || 
                        'Không thể từ chối sự kiện';
    throw new Error(errorMessage);
  }
};

const eventService = {
  // Public
  getPublicEvents,
  createEvent,
  searchEvents,
  
  // Organizer
  getOrganizerEvents,
  createOrganizerEvent,
  updateOrganizerEvent,
  deleteOrganizerEvent,
  getOrganizerEventById,
  
  // Admin
  getAdminEvents,
  approveEvent,
  rejectEvent,
};

export default eventService;