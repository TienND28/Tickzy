import axiosClient from '../api/axiosClient';
import { normalizeRole } from '../utils/roleUtils';

// Types
// Frontend và Backend đều dùng: 'admin', 'organizer', 'attendee'
export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'attendee' | 'organizer' | 'admin'; // Frontend và Backend đều dùng 'attendee'
  profileImage?: string;
  phone?: string;
  address?: string;
  dateOfBirth?: string;
  preferences?: {
    eventTypes?: string[];
    notifications?: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export interface UpdateUserProfileData {
  name?: string;
  phone?: string;
  address?: string;
  dateOfBirth?: string;
  profileImage?: string;
  preferences?: {
    eventTypes?: string[];
    notifications?: boolean;
  };
}

/**
 * User Service - Kết nối với backend user profile APIs
 * Backend routes: GET/PUT /api/user/profile
 */

/**
 * Lấy thông tin profile của user hiện tại - ✅ BACKEND CÓ SẴN
 * GET /api/user/profile
 */
export const getUserProfile = async (): Promise<User> => {
  try {
    const response = await axiosClient.get('/api/user/profile');
    const data = response.data as any;
    
    const userData = data.data || data.user || data;

    // Fallback: nếu backend không trả role thì lấy từ localStorage để tránh mất quyền hiện tại
    let cachedRole: string | undefined;
    try {
      const cachedUserStr = localStorage.getItem('auth_user');
      if (cachedUserStr) {
        const cachedUser = JSON.parse(cachedUserStr);
        cachedRole = cachedUser?.role;
      }
    } catch (error) {
      console.warn('⚠️ [userService] Failed to parse cached user role:', error);
    }

    // QUAN TRỌNG: Normalize role (convert 'user' cũ thành 'attendee' nếu có)
    const normalizedRole = normalizeRole(userData.role ?? cachedRole);
    
    console.log('🔄 [userService] getUserProfile - Role normalization:', {
      backendRole: userData.role,
      cachedRole,
      normalizedRole: normalizedRole,
      userId: userData.id || userData._id
    });
    
    // Return user với role đã normalize
    return {
      ...userData,
      role: normalizedRole
    };
  } catch (error: any) {
    console.error('Get user profile error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể lấy thông tin profile';
    throw new Error(errorMessage);
  }
};

/**
 * Cập nhật profile của user hiện tại - ✅ BACKEND CÓ SẴN
 * PUT /api/user/profile
 */
export const updateUserProfile = async (profileData: UpdateUserProfileData): Promise<User> => {
  try {
    const response = await axiosClient.put('/api/user/profile', profileData);
    const data = response.data as any;
    
    // Cập nhật user info trong localStorage nếu có
    const updatedUser = data.data || data.user || data;
    if (updatedUser) {
      let cachedRole: string | undefined;
      try {
        const cachedUserStr = localStorage.getItem('auth_user');
        if (cachedUserStr) {
          const cachedUser = JSON.parse(cachedUserStr);
          cachedRole = cachedUser?.role;
        }
      } catch (error) {
        console.warn('⚠️ [userService] Failed to parse cached user role while updating profile:', error);
      }

      const normalizedRole = normalizeRole(updatedUser.role ?? cachedRole);
      const userToCache = { ...updatedUser, role: normalizedRole };

      localStorage.setItem('auth_user', JSON.stringify(userToCache));
      return userToCache;
    }
    
    return updatedUser;
  } catch (error: any) {
    console.error('Update user profile error:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể cập nhật profile';
    throw new Error(errorMessage);
  }
};

/**
 * Upload ảnh profile - ✅ FIXED: Sử dụng đúng endpoint backend
 * PUT /api/user/profile với FormData (backend hỗ trợ upload avatar qua cloudinaryUpload)
 */
export const uploadProfileImage = async (imageFile: File): Promise<string> => {
  try {
    // Backend route PUT /api/user/profile hỗ trợ upload avatar qua FormData
    // Field name phải là 'avatar' theo cloudinaryUpload config
    const formData = new FormData();
    formData.append('avatar', imageFile);
    
    const response = await axiosClient.put('/api/user/profile', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    const data = response.data as any;
    const updatedUser = data.data || data.user || data;
    
    // Backend trả về user object với avatar đã được cập nhật
    const imageUrl = updatedUser.avatar || updatedUser.profileImage || updatedUser.imageUrl;
    
    if (imageUrl) {
      // Cập nhật user info trong localStorage
      const normalizedRole = normalizeRole(updatedUser.role);
      const userToCache = { ...updatedUser, role: normalizedRole };
      localStorage.setItem('auth_user', JSON.stringify(userToCache));
      return imageUrl;
    }
    
    throw new Error('Không nhận được URL ảnh từ server');
  } catch (error: any) {
    console.error('Upload profile image error:', error);
    
    // Fallback: nếu upload thất bại, convert to base64 và dùng updateUserProfile
    try {
      const base64 = await fileToBase64(imageFile);
      const updatedUser = await updateUserProfile({ profileImage: base64 });
      return updatedUser.profileImage || '';
    } catch (fallbackError) {
      const errorMessage = error.response?.data?.message || 
                         error.response?.data?.error?.details?.[0] || 
                         'Không thể upload ảnh profile';
      throw new Error(errorMessage);
    }
  }
};

/**
 * Helper function: Convert file to base64
 */
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};

/**
 * Lấy thông tin user từ localStorage
 */
export const getCachedUser = (): User | null => {
  try {
    const userStr = localStorage.getItem('auth_user');
    return userStr ? JSON.parse(userStr) : null;
  } catch (error) {
    console.error('Error parsing cached user:', error);
    return null;
  }
};

/**
 * Kiểm tra xem user có đăng nhập không
 */
export const isAuthenticated = (): boolean => {
  const token = localStorage.getItem('auth_token');
  const user = getCachedUser();
  return !!(token && user);
};

/**
 * Lấy token từ localStorage
 */
export const getAuthToken = (): string | null => {
  return localStorage.getItem('auth_token');
};

/**
 * Xóa thông tin user khỏi localStorage
 */
export const clearAuthData = (): void => {
  localStorage.removeItem('auth_token');
  localStorage.removeItem('auth_user');
};

const userService = {
  getUserProfile,
  updateUserProfile,
  uploadProfileImage,
  getCachedUser,
  isAuthenticated,
  getAuthToken,
  clearAuthData,
};

export default userService;