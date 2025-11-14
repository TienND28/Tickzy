import axiosClient from '../api/axiosClient';

// Types
export interface Venue {
  _id: string;
  name: string;
  address: string;
  capacity: number;
  description?: string;
  amenities?: string[];
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateVenueData {
  name: string;
  address: string;
  capacity: number;
  description?: string;
  amenities?: string[];
  imageUrl?: string;
}

export interface UpdateVenueData extends Partial<CreateVenueData> {}

/**
 * Venue Service - Kết nối với backend venue APIs
 * Backend routes: GET/POST/PUT/DELETE /api/venues
 */

/**
 * Lấy danh sách tất cả venues - ✅ BACKEND CÓ SẴN
 * GET /api/venues
 */
export const getAllVenues = async (): Promise<Venue[]> => {
  try {
    const response = await axiosClient.get('/api/venues');
    const data = response.data as any;
    
    return data.data || data.venues || [];
  } catch (error: any) {
    console.error('Get all venues error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể lấy danh sách địa điểm';
    throw new Error(errorMessage);
  }
};

/**
 * Lấy chi tiết venue theo ID - ✅ BACKEND CÓ SẴN
 * GET /api/venues/:id
 */
export const getVenueById = async (venueId: string): Promise<Venue> => {
  try {
    const response = await axiosClient.get(`/api/venues/${venueId}`);
    const data = response.data as any;
    
    return data.data || data.venue || data;
  } catch (error: any) {
    console.error('Get venue by id error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể lấy chi tiết địa điểm';
    throw new Error(errorMessage);
  }
};

/**
 * Tạo venue mới - ✅ BACKEND CÓ SẴN
 * POST /api/venues
 */
export const createVenue = async (venueData: CreateVenueData): Promise<Venue> => {
  try {
    const response = await axiosClient.post('/api/venues', venueData);
    const data = response.data as any;
    
    return data.data || data.venue || data;
  } catch (error: any) {
    console.error('Create venue error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể tạo địa điểm';
    throw new Error(errorMessage);
  }
};

/**
 * Cập nhật venue - ✅ BACKEND CÓ SẴN
 * PUT /api/venues/:id
 */
export const updateVenue = async (venueId: string, venueData: UpdateVenueData): Promise<Venue> => {
  try {
    const response = await axiosClient.put(`/api/venues/${venueId}`, venueData);
    const data = response.data as any;
    
    return data.data || data.venue || data;
  } catch (error: any) {
    console.error('Update venue error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể cập nhật địa điểm';
    throw new Error(errorMessage);
  }
};

/**
 * Xóa venue - ✅ BACKEND CÓ SẴN
 * DELETE /api/venues/:id
 */
export const deleteVenue = async (venueId: string): Promise<void> => {
  try {
    await axiosClient.delete(`/api/venues/${venueId}`);
  } catch (error: any) {
    console.error('Delete venue error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể xóa địa điểm';
    throw new Error(errorMessage);
  }
};

/**
 * Tìm kiếm venues theo các tiêu chí - ✅ BACKEND CÓ SẴN (nếu có)
 * GET /api/venues?search=...&capacity=...
 */
export const searchVenues = async (params: {
  search?: string;
  capacity?: number;
  city?: string;
}): Promise<Venue[]> => {
  try {
    const queryParams = new URLSearchParams();
    
    if (params.search) queryParams.append('search', params.search);
    if (params.capacity) queryParams.append('capacity', params.capacity.toString());
    if (params.city) queryParams.append('city', params.city);
    
    const response = await axiosClient.get(`/api/venues?${queryParams.toString()}`);
    const data = response.data as any;
    
    return data.data || data.venues || [];
  } catch (error: any) {
    console.error('Search venues error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể tìm kiếm địa điểm';
    throw new Error(errorMessage);
  }
};

const venueService = {
  getAllVenues,
  getVenueById,
  createVenue,
  updateVenue,
  deleteVenue,
  searchVenues,
};

export default venueService;