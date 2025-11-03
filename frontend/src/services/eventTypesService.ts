import axiosClient from "../api/axiosClient";
import { API_ENDPOINTS } from "../configs/api.config";

export interface EventType {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface EventTypesResponse {
  status?: boolean;
  message?: string;
  data?: EventType[];
}

/**
 * Lấy danh sách loại sự kiện
 * GET /api/event-types
 */
export const getEventTypes = async (): Promise<EventType[]> => {
  try {
    const response = await axiosClient.get('/event-types');
    const data = response.data as any;
    
    // Handle both direct array and wrapped response
    if (Array.isArray(data)) {
      return data;
    } else if (data.data && Array.isArray(data.data)) {
      return data.data;
    } else {
      return data as EventType[];
    }
  } catch (error: any) {
    console.error('Error fetching event types:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy danh sách loại sự kiện');
  }
};

/**
 * Lấy chi tiết loại sự kiện
 * GET /api/event-types/:id
 */
export const getEventTypeById = async (id: string): Promise<EventType> => {
  try {
    const response = await axiosClient.get(`/event-types/${id}`);
    const data = response.data as any;
    
    // Handle both direct object and wrapped response
    if (data.data) {
      return data.data;
    } else {
      return data as EventType;
    }
  } catch (error: any) {
    console.error('Error fetching event type:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy thông tin loại sự kiện');
  }
};

// Test function để kiểm tra kết nối
export const testEventTypesConnection = async (): Promise<boolean> => {
  try {
    await getEventTypes();
    console.log('✅ Event Types API connection successful');
    return true;
  } catch (error) {
    console.error('❌ Event Types API connection failed:', error);
    return false;
  }
};

// Export default eventTypesService
const eventTypesService = {
  getAllEventTypes: getEventTypes,
  getEventTypes,
  getEventTypeById,
  testEventTypesConnection,
};

export default eventTypesService;