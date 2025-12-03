import axiosClient from '../api/axiosClient';

// Types
export interface Event {
  _id: string;
  // Các field cũ giữ nguyên
  title: string;
  description: string;
  date: string;
  
  // Các field mới bổ sung cho UI mới
  name?: string;         // Backend mới trả về name
  startTime?: string;
  endTime?: string;
  coverImage?: string;   // Backend mới trả về coverImage
  eventTypeId?: string;

  // Thông tin loại vé (ghép với schema backend ticketTypes)
  ticketTypes?: Array<{
    name: string;
    price: number;
    quantity: number;
    description?: string;
    image?: string;
  }>;
  
  // Venue & Organizer đổi thành any để chấp nhận cả ID string hoặc Object populate
  venue: any; 
  organizer: any;
  
  status: 'pending' | 'approved' | 'rejected' | 'published'; // Thêm status published
  isPublished?: boolean;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

// [UPDATE 2] Interface params cho tìm kiếm
export interface PublicEventParams {
  keyword?: string; 
  type?: string;    
  limit?: number;   
  page?: number;
  sort?: string;
}

export interface CreateEventData {
  title: string;
  description: string;
  date: string;
  venue: string;
  imageUrl?: string;
  // Thêm field optional để tương thích
  name?: string;
  startTime?: string;
  endTime?: string;
  eventTypeId?: string;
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
 * Lấy danh sách events công khai
 * GET /api/events
 * * Lưu ý: Endpoint này trả về published events (public)
 * Để lấy events của organizer, dùng getOrganizerEvents() (cùng endpoint nhưng có token)
 * * [UPDATED]: Đã thêm params để hỗ trợ lọc và phân trang cho Homepage
 */
export const getPublicEvents = async (params?: PublicEventParams): Promise<Event[]> => {
  try {
    // [MODIFIED] Thêm params vào request
    const response = await axiosClient.get('/api/events', { params });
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
    // Homepage không nên throw error để tránh crash, trả về mảng rỗng
    return [];
  }
};

/**
 * [NEW] Lấy chi tiết sự kiện Public (Dùng cho trang chi tiết sự kiện)
 * GET /api/events/:id
 */
export const getEventById = async (id: string): Promise<Event> => {
  try {
    const response = await axiosClient.get(`/api/events/${id}`);
    const data = response.data as any;
    
    // ✅ FIXED: Log để debug response từ backend
    console.log('📡 [eventService] getEventById response:', {
      status: data.status,
      hasData: !!data.data,
      hasEvent: !!data.event,
      ticketTypes: data.data?.ticketTypes || data.event?.ticketTypes || data.ticketTypes,
      ticketTypesCount: Array.isArray(data.data?.ticketTypes || data.event?.ticketTypes || data.ticketTypes) 
        ? (data.data?.ticketTypes || data.event?.ticketTypes || data.ticketTypes).length 
        : 0
    });
    
    const eventData = data.data || data.event || data;
    
    // ✅ FIXED: Log ticketTypes để verify có quantity không
    if (eventData.ticketTypes && Array.isArray(eventData.ticketTypes)) {
      console.log('🎟️ [eventService] Ticket types from backend:', eventData.ticketTypes.map((t: any) => ({
        name: t.name,
        price: t.price,
        quantity: t.quantity,
        hasQuantity: typeof t.quantity === 'number'
      })));
    }
    
    return eventData;
  } catch (error: any) {
    console.error('❌ [eventService] getEventById error:', error);
    const errorMessage = error.response?.data?.message || 'Không thể lấy thông tin sự kiện';
    throw new Error(errorMessage);
  }
};

/**
 * Tìm kiếm events 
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
 * Tạo event mới - 
 * POST /api/events (với protectRoute, chỉ organizer/admin mới tạo được)
 * * Lưu ý: Đây là alias của createOrganizerEvent, giữ lại để tương thích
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
 * Lấy events của organizer 
 * GET /api/events (với protectRoute, backend sẽ filter theo organizer hiện tại)
 * * Lưu ý: Backend không có route riêng /api/organizer/events
 * Sử dụng /api/events với token, backend sẽ tự động filter theo user role
 */
export const getOrganizerEvents = async (): Promise<Event[]> => {
  try {
    // Backend route /api/events/mine trả về events với approval status
    const response = await axiosClient.get('/api/events/mine');
    const data = response.data as any;
    
    console.log('📥 [getOrganizerEvents] API response:', {
      hasData: !!data.data,
      dataLength: data.data?.length,
      firstEvent: data.data?.[0],
      structure: Object.keys(data)
    });
    
    // Backend trả về { status: true, data: [...] } với structure { event, approval }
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
 * Tạo event mới cho organizer 
 * POST /api/events (với protectRoute, chỉ organizer/admin mới tạo được)
 * * Lưu ý: Backend sẽ tự động gán organizerId từ token
 */
export const createOrganizerEvent = async (eventData: CreateEventData | FormData): Promise<Event> => {
  try {
    // Xử lý FormData: set Content-Type đúng và để axios tự động set boundary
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
    console.error('❌ [eventService] Create organizer event error:', error);
    console.error('❌ [eventService] Error response:', error.response?.data);
    console.error('❌ [eventService] Error details:', error.response?.data?.details);
    
    // Hiển thị lỗi chi tiết hơn
    let errorMessage = 'Không thể tạo sự kiện';
    if (error.response?.data) {
      const errorData = error.response.data;
      if (errorData.details) {
        // Nếu có details là array, lấy message từ array
        if (Array.isArray(errorData.details)) {
          const firstError = errorData.details[0];
          if (typeof firstError === 'string') {
            errorMessage = firstError;
          } else if (firstError?.messages && Array.isArray(firstError.messages)) {
            errorMessage = firstError.messages[0];
          } else if (firstError?.field && firstError?.messages) {
            errorMessage = `${firstError.field}: ${firstError.messages[0]}`;
          }
        } else if (typeof errorData.details === 'string') {
          errorMessage = errorData.details;
        }
      } else if (errorData.message) {
        errorMessage = errorData.message;
      }
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    throw new Error(errorMessage);
  }
};

/**
 * Cập nhật event của organizer 
 * PUT /api/events/:id (với protectRoute, chỉ owner mới update được)
 * * Lưu ý: Backend hỗ trợ FormData với eventImage và coverImage files
 */
export const updateOrganizerEvent = async (eventId: string, eventData: UpdateEventData | FormData): Promise<Event> => {
  try {
    // Xử lý FormData: set Content-Type đúng và để axios tự động set boundary
    const isFormData = eventData instanceof FormData;
    const config = isFormData ? {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    } : {};
    
    console.log('📤 [eventService] Updating organizer event:', {
      eventId,
      isFormData,
      data: isFormData ? 'FormData' : eventData
    });
    
    const response = await axiosClient.put(`/api/events/${eventId}`, eventData, config);
    const data = response.data as any;
    
    console.log('📥 [eventService] Event updated:', data);
    
    // Backend có thể trả về { status: true, data: {...} } hoặc { success: true, data: {...} }
    return data.data || data.event || data;
  } catch (error: any) {
    console.error('❌ [eventService] Update organizer event error:', error);
    console.error('❌ [eventService] Error response:', error.response?.data);
    console.error('❌ [eventService] Error details:', error.response?.data?.details);
    
    // Hiển thị lỗi chi tiết hơn
    let errorMessage = 'Không thể cập nhật sự kiện';
    if (error.response?.data) {
      const errorData = error.response.data;
      if (errorData.details) {
        // Nếu có details là array, lấy message từ array
        if (Array.isArray(errorData.details)) {
          const firstError = errorData.details[0];
          if (typeof firstError === 'string') {
            errorMessage = firstError;
          } else if (firstError?.messages && Array.isArray(firstError.messages)) {
            errorMessage = firstError.messages[0];
          } else if (firstError?.field && firstError?.messages) {
            errorMessage = `${firstError.field}: ${firstError.messages[0]}`;
          }
        } else if (typeof errorData.details === 'string') {
          errorMessage = errorData.details;
        }
      } else if (errorData.message) {
        errorMessage = errorData.message;
      }
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    throw new Error(errorMessage);
  }
};

/**
 * Xóa event của organizer 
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
 * Lấy chi tiết event của organizer 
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

/**
 * Organizer gửi event draft để phê duyệt
 * POST /api/events/:id/submit-approval
 * * Lưu ý: Chỉ organizer mới có thể submit event của mình để admin phê duyệt
 */
export const submitEventForApproval = async (eventId: string): Promise<Event> => {
  try {
    const response = await axiosClient.post(`/api/events/${eventId}/submit-approval`);
    const data = response.data as any;
    
    // Backend trả về { status: true, message: "...", data: {...} }
    return data.data || data.event || data;
  } catch (error: any) {
    console.error('Submit event for approval error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.details || 
                        'Không thể gửi sự kiện để phê duyệt';
    throw new Error(errorMessage);
  }
};

// ======================== ADMIN EVENT MANAGEMENT ========================

/**
 * Admin lấy tất cả events 
 * GET /api/admin/events?status=&q=&startDate=&endDate=&page=&limit=
 * * Lưu ý: Backend trả về events kèm approval data (aggregate từ EventApproval collection)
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
 * Admin tạo event mới 
 * POST /api/events (admin có quyền tạo event, sẽ tự động publish)
 */
export const createAdminEvent = async (eventData: any): Promise<any> => {
  try {
    const isFormData = eventData instanceof FormData;
    const config = isFormData ? {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    } : {};
    
    console.log('📤 [eventService] Creating admin event:', {
      isFormData,
      data: isFormData ? 'FormData' : eventData
    });
    
    const response = await axiosClient.post('/api/events', eventData, config);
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
 * Admin cập nhật event 
 * PUT /api/events/:id
 */
export const updateAdminEvent = async (eventId: string, eventData: any): Promise<any> => {
  try {
    const isFormData = eventData instanceof FormData;
    const config = isFormData ? {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    } : {};
    
    console.log('📤 [eventService] Updating admin event:', {
      eventId,
      isFormData,
      data: isFormData ? 'FormData' : eventData
    });
    
    const response = await axiosClient.put(`/api/events/${eventId}`, eventData, config);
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
 * Admin xóa event 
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
 * Admin phê duyệt event 
 * POST /api/admin/events/:id/approve
 * * Lưu ý: Backend sử dụng POST /approve thay vì PUT với status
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
 * Admin từ chối event 
 * POST /api/admin/events/:id/reject
 * * Lưu ý: Backend yêu cầu reason là bắt buộc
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

/**
 * Organizer: Gửi event để phê duyệt
 * POST /api/events/:id/submit-approval
 */
export const submitForApproval = async (eventId: string): Promise<Event> => {
  try {
    const response = await axiosClient.post(`/api/events/${eventId}/submit-approval`);
    const data = response.data as any;
    
    // Backend có thể trả về { status: true, data: {...} } hoặc { success: true, data: {...} }
    return data.data || data.event || data;
  } catch (error: any) {
    console.error('Submit for approval error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể gửi yêu cầu phê duyệt';
    throw new Error(errorMessage);
  }
};

const eventService = {
  // Public
  getPublicEvents,
  getEventById, // [NEW]
  createEvent,
  searchEvents,
  
  // Organizer
  getOrganizerEvents,
  createOrganizerEvent,
  updateOrganizerEvent,
  deleteOrganizerEvent,
  getOrganizerEventById,
  submitEventForApproval,
  
  // Admin
  getAdminEvents,
  approveEvent,
  rejectEvent,
  // Admin CRUD extras
  createAdminEvent,
  updateAdminEvent,
  deleteAdminEvent
};

export default eventService;