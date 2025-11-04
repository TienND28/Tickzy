import axiosClient from "../api/axiosClient";
import { API_ENDPOINTS } from "../configs/api.config";
import { mockUsers } from "../mocks/users";

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    name?: string;
    fullName?: string;
    email: string;
    role?: 'admin' | 'organizer' | 'user' | 'attendee';
    phone?: string;
    avatar?: string;
    picture?: string;
    birthday?: string;
    gender?: string;
  };
}

export interface EmailCheckResponse {
  exists: boolean;
  hasPassword: boolean;
  hasGoogleId: boolean;
  message?: string;
}

/**
 * Mock Login - Để test khi backend chưa có API
 */
export const loginWithMockData = async (email: string, password: string): Promise<AuthResponse> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));
  
  // Tìm user trong mock data
  const user = mockUsers.find(u => u.email === email && u.password === password);
  
  if (!user) {
    throw new Error('Invalid email or password');
  }
  
  // Tạo mock token
  const mockToken = `mock_token_${user.id}_${Date.now()}`;
  
  return {
    token: mockToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      avatar: user.avatar
    }
  };
};

/**
 * Kiểm tra email đã tồn tại và loại tài khoản
 */
export const checkEmailExists = async (email: string): Promise<EmailCheckResponse> => {
  try {
    const response = await axiosClient.post('/auth/check-email', { email });
    return response.data as EmailCheckResponse;
  } catch (error: any) {
    // Nếu API chưa có endpoint này, trả về default
    return {
      exists: false,
      hasPassword: false,
      hasGoogleId: false
    };
  }
};

/**
 * Đăng nhập bằng email/password - ✅ BACKEND CÓ SẴN
 * POST /api/auth/login
 */
export const loginWithCredentials = async (email: string, password: string): Promise<AuthResponse> => {
  try {
    const response = await axiosClient.post('/auth/login', { email, password });
    const data = response.data as AuthResponse;
    
    // Lưu token và user info vào localStorage
    if (data.token) {
      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('auth_user', JSON.stringify(data.user));
    }
    
    return data;
  } catch (error: any) {
    console.error('Login error:', error);
    throw new Error(error.response?.data?.message || 'Đăng nhập thất bại');
  }
};

/**
 * Đăng ký tài khoản mới - ✅ BACKEND CÓ SẴN
 * POST /api/auth/register
 */
export const registerWithCredentials = async (name: string, email: string, password: string): Promise<AuthResponse> => {
  try {
    const response = await axiosClient.post('/auth/register', { name, email, password });
    const data = response.data as AuthResponse;
    
    // Lưu token và user info vào localStorage nếu backend trả về (auto login)
    if (data.token) {
      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('auth_user', JSON.stringify(data.user));
    }
    
    return data;
  } catch (error: any) {
    console.error('Register error:', error);
    throw new Error(error.response?.data?.message || 'Đăng ký thất bại');
  }
};

/**
 * Đăng xuất - ✅ BACKEND CÓ SẴN
 * POST /api/auth/logout
 */
export const logout = async (): Promise<void> => {
  try {
    await axiosClient.post('/auth/logout');
  } catch (error: any) {
    console.error('Logout error:', error);
    // Vẫn xóa local storage dù API call thất bại
  } finally {
    // Xóa token và user info khỏi localStorage
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
  }
};

/**
 * Lấy danh sách sessions - ✅ BACKEND CÓ SẴN  
 * GET /api/auth/sessions
 */
export const getSessions = async (): Promise<any[]> => {
  try {
    const response = await axiosClient.get('/auth/sessions');
    const data = response.data as any;
    
    return data.data || data.sessions || [];
  } catch (error: any) {
    console.error('Get sessions error:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy danh sách sessions');
  }
};

/**
 * Đăng nhập/liên kết với Google
 */
export const loginWithGoogle = async (credential: string): Promise<AuthResponse> => {
  const response = await axiosClient.post('/auth/google', { credential });
  return response.data as AuthResponse;
};

/**
 * Liên kết tài khoản Google với tài khoản hiện tại
 */
export const linkGoogleAccount = async (credential: string, password: string): Promise<AuthResponse> => {
  const response = await axiosClient.post('/auth/link-google', { credential, password });
  return response.data as AuthResponse;
};

/**
 * Google OAuth Login - Sử dụng popup window - ✅ BACKEND CÓ SẴN
 * Backend sẽ xử lý OAuth flow và trả về token qua postMessage
 */
export const initiateGoogleLogin = (): Promise<AuthResponse> => {
  return new Promise((resolve, reject) => {
    const width = 500;
    const height = 600;
    const left = window.screenX + (window.outerWidth - width) / 2;
    const top = window.screenY + (window.outerHeight - height) / 2;
    
    console.log('🚀 Opening Google OAuth popup:', API_ENDPOINTS.AUTH.GOOGLE_START);
    
    const popup = window.open(
      API_ENDPOINTS.AUTH.GOOGLE_START,
      'Google Login',
      `width=${width},height=${height},left=${left},top=${top}`
    );

    if (!popup) {
      reject(new Error('Không thể mở popup. Vui lòng cho phép popup cho trang này.'));
      return;
    }

    // Listen for message from popup
    const handleMessage = (event: MessageEvent) => {
      // Security: Check origin
      if (event.origin !== window.location.origin) {
        console.log('⚠️ Message from different origin ignored:', event.origin);
        return;
      }
      
      console.log('📨 Received message from popup:', event.data);
      
      if (event.data.type === 'GOOGLE_LOGIN_SUCCESS') {
        const { token, user } = event.data.payload;
        console.log('✅ Google login successful:', { token: !!token, user });
        
        // Lưu token và user info
        localStorage.setItem('auth_token', token);
        localStorage.setItem('auth_user', JSON.stringify(user));
        
        popup?.close();
        window.removeEventListener('message', handleMessage);
        resolve({ token, user });
      } else if (event.data.type === 'GOOGLE_LOGIN_ERROR') {
        console.error('❌ Google login error:', event.data.error);
        popup?.close();
        window.removeEventListener('message', handleMessage);
        reject(new Error(event.data.error));
      }
    };

    window.addEventListener('message', handleMessage);
    
    // Cleanup if popup is closed manually
    const checkPopup = setInterval(() => {
      if (popup?.closed) {
        console.log('🔒 Popup closed manually');
        clearInterval(checkPopup);
        window.removeEventListener('message', handleMessage);
        reject(new Error('Người dùng đã đóng cửa sổ đăng nhập'));
      }
    }, 1000);
  });
};

// Export default authService
const authService = {
  loginWithCredentials,
  registerWithCredentials,
  logout,
  getSessions,
  loginWithGoogle,
  linkGoogleAccount,
  initiateGoogleLogin,
};

export default authService;