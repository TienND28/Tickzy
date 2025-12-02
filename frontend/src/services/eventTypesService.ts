import axiosClient from "../api/axiosClient";

// --- INTERFACES ---

export interface EventType {
  _id: string;
  id?: string; // Hỗ trợ cả 2 trường hợp
  name: string;
  description?: string;
  image?: string;
  icon?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// Đã thêm lại phần bạn yêu cầu
export interface EventTypesResponse {
  status?: boolean;
  message?: string;
  data?: EventType[];
}

// --- MAIN FUNCTIONS ---

/**
 * Lấy danh sách tất cả loại sự kiện (Dùng cho Homepage/Discover/Admin)
 * GET /api/event-types
 */
export const getAllEventTypes = async (): Promise<EventType[]> => {
  try {
    const response = await axiosClient.get('/api/event-types');
    const data = response.data as any;
    
    // Xử lý linh hoạt các kiểu trả về của Backend
    if (Array.isArray(data)) return data;
    if (data.data && Array.isArray(data.data)) return data.data;
    return [];
  } catch (error: any) {
    console.error('Error fetching event types:', error);
    // Trả về mảng rỗng để Frontend không bị trắng trang
    return [];
  }
};

// Alias cho getAllEventTypes (để tương thích code cũ nếu có chỗ gọi getEventTypes)
export const getEventTypes = getAllEventTypes;

/**
 * Lấy chi tiết một loại sự kiện
 * GET /api/event-types/:id
 */
export const getEventTypeById = async (id: string): Promise<EventType> => {
  try {
    const response = await axiosClient.get(`/api/event-types/${id}`);
    const data = response.data as any;
    
    // Handle both direct object and wrapped response
    if (data.data) {
      return data.data;
    } else {
      return data as EventType;
    }
  } catch (error: any) {
    console.error('Error fetching event type detail:', error);
    const errorMessage = error.response?.data?.message || 'Không thể lấy thông tin loại sự kiện';
    throw new Error(errorMessage);
  }
};

/**
 * Tìm kiếm loại sự kiện
 * GET /api/event-types/search?q=...
 */
export const searchEventTypes = async (params?: { q?: string }): Promise<EventType[]> => {
  try {
    const response = await axiosClient.get('/api/event-types/search', { params });
    const data = response.data as any;
    
    if (Array.isArray(data)) return data;
    if (data.data && Array.isArray(data.data)) return data.data;
    return [];
  } catch (error: any) {
    console.error('Search event types error:', error);
    throw new Error(error.response?.data?.message || 'Không thể tìm kiếm loại sự kiện');
  }
};

/**
 * Test kết nối (Giữ lại từ code cũ của bạn)
 */
export const testEventTypesConnection = async (): Promise<boolean> => {
  try {
    await getAllEventTypes();
    console.log('✅ Event Types API connection successful');
    return true;
  } catch (error) {
    console.error('❌ Event Types API connection failed:', error);
    return false;
  }
};

const eventTypesService = {
  getAllEventTypes,
  getEventTypes, // Giữ lại alias cũ
  getEventTypeById,
  searchEventTypes,
  testEventTypesConnection,
};

export default eventTypesService;