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
 * - GET/POST /api/events (public events)
 * - Admin: GET/PUT /api/admin/events/:id (approve/reject)
 * - Organizer: GET/POST/PUT/DELETE /api/organizer/events
 */

/**
 * Lấy danh sách events công khai - ✅ BACKEND CÓ SẴN
 * GET /api/events
 */
export const getPublicEvents = async (): Promise<Event[]> => {
  try {
    const response = await axiosClient.get('/events');
    const data = response.data as any;
    
    return data.data || data.events || [];
  } catch (error: any) {
    console.error('Get public events error:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy danh sách sự kiện');
  }
};

/**
 * Tạo event mới - ✅ BACKEND CÓ SẴN
 * POST /api/events
 */
export const createEvent = async (eventData: CreateEventData | FormData): Promise<Event> => {
  try {
    const isFormData = eventData instanceof FormData;
    const config = isFormData ? {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    } : {};
    
    const response = await axiosClient.post('/events', eventData, config);
    const data = response.data as any;
    
    return data.data || data.event || data;
  } catch (error: any) {
    console.error('Create event error:', error);
    throw new Error(error.response?.data?.message || 'Không thể tạo sự kiện');
  }
};

// ======================== ORGANIZER EVENT MANAGEMENT ========================

/**
 * Lấy events của organizer - ✅ BACKEND CÓ SẴN  
 * GET /api/organizer/events
 */
export const getOrganizerEvents = async (): Promise<Event[]> => {
  try {
    const response = await axiosClient.get('/organizer/events');
    const data = response.data as any;
    
    return data.data || data.events || [];
  } catch (error: any) {
    console.error('Get organizer events error:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy danh sách sự kiện của bạn');
  }
};

/**
 * Tạo event mới cho organizer - ✅ BACKEND CÓ SẴN
 * POST /api/organizer/events
 */
export const createOrganizerEvent = async (eventData: CreateEventData): Promise<Event> => {
  try {
    const response = await axiosClient.post('/organizer/events', eventData);
    const data = response.data as any;
    
    return data.data || data.event || data;
  } catch (error: any) {
    console.error('Create organizer event error:', error);
    throw new Error(error.response?.data?.message || 'Không thể tạo sự kiện');
  }
};

/**
 * Cập nhật event của organizer - ✅ BACKEND CÓ SẴN
 * PUT /api/organizer/events/:id
 */
export const updateOrganizerEvent = async (eventId: string, eventData: UpdateEventData): Promise<Event> => {
  try {
    const response = await axiosClient.put(`/organizer/events/${eventId}`, eventData);
    const data = response.data as any;
    
    return data.data || data.event || data;
  } catch (error: any) {
    console.error('Update organizer event error:', error);
    throw new Error(error.response?.data?.message || 'Không thể cập nhật sự kiện');
  }
};

/**
 * Xóa event của organizer - ✅ BACKEND CÓ SẴN
 * DELETE /api/organizer/events/:id
 */
export const deleteOrganizerEvent = async (eventId: string): Promise<void> => {
  try {
    await axiosClient.delete(`/organizer/events/${eventId}`);
  } catch (error: any) {
    console.error('Delete organizer event error:', error);
    throw new Error(error.response?.data?.message || 'Không thể xóa sự kiện');
  }
};

/**
 * Lấy chi tiết event của organizer - ✅ BACKEND CÓ SẴN
 * GET /api/organizer/events/:id
 */
export const getOrganizerEventById = async (eventId: string): Promise<Event> => {
  try {
    const response = await axiosClient.get(`/organizer/events/${eventId}`);
    const data = response.data as any;
    
    return data.data || data.event || data;
  } catch (error: any) {
    console.error('Get organizer event by id error:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy chi tiết sự kiện');
  }
};

// ======================== ADMIN EVENT MANAGEMENT ========================

/**
 * Admin lấy tất cả events - ✅ BACKEND CÓ SẴN
 * GET /api/admin/events
 */
export const getAdminEvents = async (): Promise<Event[]> => {
  try {
    const response = await axiosClient.get('/admin/events');
    const data = response.data as any;
    
    return data.data || data.events || [];
  } catch (error: any) {
    console.error('Get admin events error:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy danh sách sự kiện');
  }
};

/**
 * Admin phê duyệt event - ✅ BACKEND CÓ SẴN
 * PUT /api/admin/events/:id (với status: 'approved')
 */
export const approveEvent = async (eventId: string): Promise<Event> => {
  try {
    const response = await axiosClient.put(`/admin/events/${eventId}`, { status: 'approved' });
    const data = response.data as any;
    
    return data.data || data.event || data;
  } catch (error: any) {
    console.error('Approve event error:', error);
    throw new Error(error.response?.data?.message || 'Không thể phê duyệt sự kiện');
  }
};

/**
 * Admin từ chối event - ✅ BACKEND CÓ SẴN
 * PUT /api/admin/events/:id (với status: 'rejected')
 */
export const rejectEvent = async (eventId: string, reason?: string): Promise<Event> => {
  try {
    const response = await axiosClient.put(`/admin/events/${eventId}`, { 
      status: 'rejected',
      rejectionReason: reason 
    });
    const data = response.data as any;
    
    return data.data || data.event || data;
  } catch (error: any) {
    console.error('Reject event error:', error);
    throw new Error(error.response?.data?.message || 'Không thể từ chối sự kiện');
  }
};

const eventService = {
  // Public
  getPublicEvents,
  createEvent,
  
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