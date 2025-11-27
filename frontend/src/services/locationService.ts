import axiosClient from '../api/axiosClient';

// Types
export interface Province {
  _id: string;
  name: string;
  deleted?: boolean;
}

export interface District {
  _id: string;
  name: string;
  province?: string | { _id: string; name: string };
  provinceId?: string | { _id: string; name: string };
  deleted?: boolean;
}

export interface Ward {
  _id: string;
  name: string;
  district?: string | { _id: string; name: string };
  districtId?: string | { _id: string; name: string };
  deleted?: boolean;
}

/**
 * Location Service - Kết nối với backend location APIs
 */

/**
 * Lấy danh sách tất cả provinces (public - chỉ active)
 * GET /api/provinces
 */
export const getAllProvinces = async (): Promise<Province[]> => {
  try {
    const response = await axiosClient.get('/api/provinces');
    const data = response.data as any;
    // Backend trả về trực tiếp array hoặc có thể có wrapper
    if (Array.isArray(data)) {
      return data;
    }
    return data.data || data.provinces || [];
  } catch (error: any) {
    console.error('Get all provinces error:', error);
    console.error('Error details:', error.response?.data || error.message);
    return [];
  }
};

/**
 * Admin: Lấy danh sách tất cả provinces (bao gồm deleted)
 * GET /api/provinces/all?status=active|deleted|all
 */
export const getAllProvincesAdmin = async (status?: 'active' | 'deleted' | 'all'): Promise<Province[]> => {
  try {
    const response = await axiosClient.get('/api/provinces/all', { params: { status } });
    const data = response.data as any;
    return data.data || data.provinces || [];
  } catch (error: any) {
    console.error('Get all provinces admin error:', error);
    return [];
  }
};

/**
 * Lấy danh sách districts theo province (public - chỉ active)
 * GET /api/districts/province/:id
 */
export const getDistrictsByProvince = async (provinceId: string): Promise<District[]> => {
  try {
    const response = await axiosClient.get(`/api/districts/province/${provinceId}`);
    const data = response.data as any;
    // Backend trả về trực tiếp array hoặc có thể có wrapper
    if (Array.isArray(data)) {
      return data;
    }
    return data.data || data.districts || [];
  } catch (error: any) {
    console.error('Get districts by province error:', error);
    console.error('Error details:', error.response?.data || error.message);
    return [];
  }
};

/**
 * Admin: Lấy danh sách tất cả districts (bao gồm deleted)
 * GET /api/districts/all?status=active|deleted|all
 */
export const getAllDistrictsAdmin = async (status?: 'active' | 'deleted' | 'all'): Promise<District[]> => {
  try {
    const response = await axiosClient.get('/api/districts/all', { params: { status } });
    const data = response.data as any;
    return data.data || data.districts || [];
  } catch (error: any) {
    console.error('Get all districts admin error:', error);
    return [];
  }
};

/**
 * Lấy danh sách wards theo district (public - chỉ active)
 * GET /api/wards/district/:id
 */
export const getWardsByDistrict = async (districtId: string): Promise<Ward[]> => {
  try {
    const response = await axiosClient.get(`/api/wards/district/${districtId}`);
    const data = response.data as any;
    // Backend trả về trực tiếp array hoặc có thể có wrapper
    if (Array.isArray(data)) {
      return data;
    }
    return data.data || data.wards || [];
  } catch (error: any) {
    console.error('Get wards by district error:', error);
    console.error('Error details:', error.response?.data || error.message);
    return [];
  }
};

/**
 * Admin: Lấy danh sách tất cả wards (bao gồm deleted)
 * GET /api/wards/all?status=active|deleted|all
 */
export const getAllWardsAdmin = async (status?: 'active' | 'deleted' | 'all'): Promise<Ward[]> => {
  try {
    const response = await axiosClient.get('/api/wards/all', { params: { status } });
    const data = response.data as any;
    return data.data || data.wards || [];
  } catch (error: any) {
    console.error('Get all wards admin error:', error);
    return [];
  }
};

const locationService = {
  getAllProvinces,
  getAllProvincesAdmin,
  getDistrictsByProvince,
  getAllDistrictsAdmin,
  getWardsByDistrict,
  getAllWardsAdmin,
};

export default locationService;

