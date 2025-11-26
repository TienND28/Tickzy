import axiosClient from '../api/axiosClient';

// Types - Updated to match backend DTO
export interface Venue {
  _id: string;
  id?: string;
  name: string;
  province: string | { _id: string; name: string };
  district: string | { _id: string; name: string };
  ward: string | { _id: string; name: string };
  street: string;
  mapUrl?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  deleted?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateVenueData {
  name: string;
  province: string; // MongoId
  district: string; // MongoId
  ward: string; // MongoId
  street: string;
  mapUrl?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
}

export interface UpdateVenueData extends Partial<CreateVenueData> {}

export interface VenueListResponse {
  data: Venue[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Venue Service - Kết nối với backend venue APIs
 * Backend routes: GET/POST/PUT/DELETE /api/venues
 */

/**
 * Lấy danh sách tất cả venues (public - chỉ active) - ✅ BACKEND CÓ SẴN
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
 * Admin: Lấy danh sách tất cả venues với filter (bao gồm deleted) - ✅ BACKEND CÓ SẴN
 * GET /api/venues/all?status=active|deleted|all&page=1&limit=20&sortField=name&sortOrder=asc&province=xxx&district=yyy&ward=zzz
 */
export const getAllVenuesAdmin = async (params?: {
  status?: 'active' | 'deleted' | 'all';
  page?: number;
  limit?: number;
  sortField?: string;
  sortOrder?: 'asc' | 'desc';
  province?: string;
  district?: string;
  ward?: string;
}): Promise<VenueListResponse> => {
  try {
    const response = await axiosClient.get('/api/venues/all', { params });
    const data = response.data as any;
    
    // Backend trả về { data: [...], pagination: {...} }
    if (data.data && data.pagination) {
      return data;
    } else if (Array.isArray(data)) {
      return {
        data: data,
        pagination: {
          page: 1,
          limit: data.length,
          total: data.length,
          totalPages: 1
        }
      };
    }
    
    return {
      data: [],
      pagination: {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0
      }
    };
  } catch (error: any) {
    console.error('Get all venues admin error:', error);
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
 * PATCH /api/venues/:id
 */
export const updateVenue = async (venueId: string, venueData: UpdateVenueData): Promise<Venue> => {
  try {
    const response = await axiosClient.patch(`/api/venues/${venueId}`, venueData);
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
 * Admin: Xóa venue (soft delete) - ✅ BACKEND CÓ SẴN
 * DELETE /api/venues/:id?force=true (permanent delete)
 * DELETE /api/venues/:id (soft delete)
 */
export const deleteVenue = async (venueId: string, force: boolean = false): Promise<void> => {
  try {
    const params = force ? { force: 'true' } : {};
    await axiosClient.delete(`/api/venues/${venueId}`, { params });
  } catch (error: any) {
    console.error('Delete venue error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể xóa địa điểm';
    throw new Error(errorMessage);
  }
};

/**
 * Admin: Khôi phục venue đã xóa - ✅ BACKEND CÓ SẴN
 * PATCH /api/venues/:id/restore
 */
export const restoreVenue = async (venueId: string): Promise<void> => {
  try {
    await axiosClient.patch(`/api/venues/${venueId}/restore`);
  } catch (error: any) {
    console.error('Restore venue error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể khôi phục địa điểm';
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
  getAllVenuesAdmin,
  getVenueById,
  createVenue,
  updateVenue,
  deleteVenue,
  restoreVenue,
  searchVenues,
};

export default venueService;