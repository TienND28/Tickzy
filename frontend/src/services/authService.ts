import axiosClient from "../api/axiosClient";
import { API_ENDPOINTS } from "../configs/api.config";
import { mockUsers } from "../mocks/users";
import { normalizeRole } from "../utils/roleUtils";

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    name?: string;
    fullName?: string;
    email: string;
    role?: 'admin' | 'organizer' | 'attendee';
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
 * Mock Login - Để test khi backend chưa có API hoặc cho admin/user accounts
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
 * Mock Register - Fallback khi API fail hoặc cho admin/user accounts
 */
export const registerWithMockData = async (name: string, email: string, password: string): Promise<AuthResponse> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));
  
  // Check if email already exists
  const existingUser = mockUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existingUser) {
    throw new Error('Email đã được sử dụng');
  }
  
  // Create new user
  const newUser = {
    id: `${mockUsers.length + 1}`,
    email: email,
    password: password,
    name: name,
    role: 'attendee' as const,
    avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`
  };
  
  // Add to mock users array
  mockUsers.push(newUser);
  
  // Tạo mock token
  const mockToken = `mock_token_${newUser.id}_${Date.now()}`;
  
  return {
    token: mockToken,
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      avatar: newUser.avatar
    }
  };
};

/**
 * Kiểm tra email đã tồn tại và loại tài khoản
 * 
 * Strategy: Thử register với email đó (nhưng không thực sự tạo user)
 * - Nếu backend trả về 409 "Email already exists" → email đã tồn tại
 * - Nếu backend trả về 201 → email chưa tồn tại (nhưng ta không lưu user này)
 * 
 * Tuy nhiên, cách này sẽ tạo user mới nếu email chưa tồn tại.
 * 
 * Cách tốt hơn: Thử login với email và password dummy để check:
 * - Backend sẽ trả về lỗi cụ thể cho từng trường hợp
 */
export const checkEmailExists = async (email: string): Promise<EmailCheckResponse> => {
  try {
    console.log('🔍 [checkEmailExists] Checking email:', email);
    
    // Strategy 1: Thử login với dummy password để check email có tồn tại không
    // Backend sẽ trả về lỗi cụ thể cho từng trường hợp
    try {
      await axiosClient.post('/api/auth/login', { 
        email, 
        password: 'dummy_password_check_' + Date.now() // Unique để tránh cache
      });
      
      // Nếu login thành công (không bao giờ xảy ra với dummy password)
      console.log('⚠️ [checkEmailExists] Login succeeded with dummy password (unexpected)');
      return {
        exists: true,
        hasPassword: true,
        hasGoogleId: false
      };
    } catch (loginError: any) {
      const errorMessage = loginError.response?.data?.message || 
                          loginError.response?.data?.error?.details?.[0] || 
                          '';
      const statusCode = loginError.response?.status;
      
      console.log('🔍 [checkEmailExists] Login error:', {
        status: statusCode,
        message: errorMessage
      });
      
      // "Account does not exist" → Email chưa tồn tại
      // Backend trả về: "Account does not exist"
      if (errorMessage.includes('Account does not exist') || 
          errorMessage.includes('does not exist')) {
        console.log('✅ [checkEmailExists] Email does NOT exist');
        return {
          exists: false,
          hasPassword: false,
          hasGoogleId: false
        };
      }
      
      // "This account was created with social login. Please sign in with Google." → Email tồn tại nhưng chỉ có Google
      // Backend trả về: "This account was created with social login. Please sign in with Google."
      if (errorMessage.includes('This account was created with social login') || 
          errorMessage.includes('social login') ||
          (errorMessage.includes('Please sign in with Google') && !errorMessage.includes('Incorrect'))) {
        console.log('✅ [checkEmailExists] Email exists with Google only (no password)');
        return {
          exists: true,
          hasPassword: false,
          hasGoogleId: true
        };
      }
      
      // "Incorrect email or password" → Email tồn tại và có password (nhưng password sai)
      // Backend trả về: "Incorrect email or password"
      if (errorMessage.includes('Incorrect email or password') || 
          errorMessage.includes('Incorrect')) {
        console.log('✅ [checkEmailExists] Email exists with password');
        return {
          exists: true,
          hasPassword: true,
          hasGoogleId: false // Chưa biết chắc, nhưng có password
        };
      }
      
      // Các lỗi khác (ví dụ: email chưa verify, user bị khoá, request invalid, v.v.)
      // Không chắc chắn email tồn tại → cho phép tiếp tục và để backend register validate
      console.log('ℹ️ [checkEmailExists] Unknown login error, treating as non-existent email.', {
        status: statusCode,
        message: errorMessage
      });
      return {
        exists: false,
        hasPassword: false,
        hasGoogleId: false
      };
    }
  } catch (error: any) {
    console.error('❌ [checkEmailExists] Error checking email:', error);
    // Nếu có lỗi network/server, trả về exists=false để cho phép thử register (backend sẽ validate)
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
 * 
 * Backend response format: { status: true, message: "...", data: { user: {...}, token: "..." } }
 * 
 * LƯU Ý: Cần user tồn tại trong database và có password đúng
 */
export const loginWithCredentials = async (email: string, password: string): Promise<AuthResponse> => {
  try {
    console.log('🔐 [authService] Attempting login with API:', email);
    console.log('🔐 [authService] API endpoint: /api/auth/login');
    
    const response = await axiosClient.post('/api/auth/login', { email, password });
    const backendData = response.data as any;
    
    console.log('🔐 [authService] Login response status:', response.status);
    console.log('🔐 [authService] Login response data:', backendData);
    
    // Backend trả về format: { status: true, message: "...", data: { user: {...}, token: "..." } }
    if (backendData.status && backendData.data) {
      const userData = backendData.data.user || {};
      const token = backendData.data.token || '';
      
      console.log('✅ [authService] Login successful - Token received:', token ? `${token.substring(0, 30)}...` : 'NO TOKEN');
      console.log('✅ [authService] User data:', { id: userData.id, email: userData.email, role: userData.role });
      
      // Normalize user ID - backend có thể trả về _id (MongoDB ObjectId) hoặc id (string)
      let userId = '';
      if (userData.id) {
        userId = typeof userData.id === 'object' ? String(userData.id) : userData.id.toString();
      } else if (userData._id) {
        userId = typeof userData._id === 'object' ? String(userData._id) : userData._id.toString();
      }
      
      // QUAN TRỌNG: Normalize role (convert 'user' cũ thành 'attendee' nếu có)
      // Frontend và Backend đều dùng: 'admin', 'organizer', 'attendee'
      const normalizedRole = normalizeRole(userData.role);
      
      console.log('🔄 [authService] Role normalization:', {
        backendRole: userData.role,
        normalizedRole: normalizedRole,
        userId: userId
      });
      
      const authResponse: AuthResponse = {
        token: token,
        user: {
          id: userId,
          name: userData.name || userData.fullName || '',
          email: userData.email || email,
          role: normalizedRole,
          phone: userData.phone || undefined,
          avatar: userData.avatar || undefined,
          birthday: userData.birthday || undefined,
          gender: userData.gender || undefined,
        }
      };
    
      // Lưu token và user info vào localStorage
      // QUAN TRỌNG: Xóa localStorage cũ trước để đảm bảo lấy role mới nhất từ backend
      if (authResponse.token) {
        // Xóa token và user cũ trước khi lưu mới
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
        
        // Lưu token và user mới với role mới nhất từ backend
        localStorage.setItem('auth_token', authResponse.token);
        localStorage.setItem('auth_user', JSON.stringify(authResponse.user));
        console.log('💾 [authService] Token and user saved to localStorage');
        console.log('💾 [authService] User role from backend:', userData.role);
        console.log('💾 [authService] User role saved to frontend:', normalizedRole);
        console.log('💾 [authService] Full user object:', JSON.stringify(authResponse.user, null, 2));
      } else {
        console.error('❌ [authService] NO TOKEN received from backend!');
        throw new Error('Không nhận được token từ server');
      }
    
      return authResponse;
    }
    
    throw new Error('Invalid response from server');
  } catch (error: any) {
    console.error('❌ [authService] Login error:', error);
    console.error('❌ [authService] Error response:', error.response?.data);
    console.error('❌ [authService] Error status:', error.response?.status);
    
    // Throw error với message rõ ràng từ backend
    // Backend trả về: { status: false, message: "...", error: { code: "...", details: [...] } }
    const errorData = error.response?.data;
    let errorMessage = 'Đăng nhập thất bại';
    
    if (errorData) {
      // Ưu tiên lấy message từ error.details (validation errors)
      if (errorData.error?.details && Array.isArray(errorData.error.details) && errorData.error.details.length > 0) {
        errorMessage = errorData.error.details[0];
      } 
      // Nếu không có details, lấy message chung
      else if (errorData.message) {
        errorMessage = errorData.message;
      }
      // Nếu error là object, thử lấy message từ đó
      else if (errorData.error && typeof errorData.error === 'object' && errorData.error.message) {
        errorMessage = errorData.error.message;
      }
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    // Thêm hướng dẫn cho lỗi session limit
    if (errorMessage.includes('active session')) {
      errorMessage += '. Vui lòng đăng xuất từ thiết bị/phiên đăng nhập khác trước.';
    }
    
    console.error('❌ [authService] Final error message:', errorMessage);
    throw new Error(errorMessage);
  }
};

/**
 * Đăng ký tài khoản mới - ✅ BACKEND CÓ SẴN
 * POST /api/auth/register
 * 
 * Lưu ý: Backend không trả về token khi register (cần verify email trước)
 * Response format: { status: true, message: "...", data: { user: { email }, emailSent } }
 */
export const registerWithCredentials = async (name: string, email: string, password: string): Promise<AuthResponse> => {
  try {
    console.log('📝 [authService] Attempting register with API:', email);
    
    const response = await axiosClient.post('/api/auth/register', { name, email, password });
    const backendData = response.data as any;
    
    console.log('📝 [authService] Register response status:', response.status);
    console.log('📝 [authService] Register response data:', backendData);
    
    // Backend trả về format: { status: true, message: "...", data: { user: { email }, emailSent } }
    // Không có token vì cần verify email trước
    if (backendData.status && backendData.data?.user?.email) {
      console.log('✅ [authService] Register successful - email:', backendData.data.user.email);
      
      // Trả về response với user info từ form (vì backend chỉ trả về email)
      // Không có token, user cần verify email trước khi login
      return {
        token: '', // Backend không trả về token khi register
        user: {
          id: '', // Backend không trả về id
          name: name,
          email: backendData.data.user.email,
          role: 'attendee' as const, // Default role
        }
      };
    }
    
    throw new Error('Invalid response from server');
  } catch (error: any) {
    console.error('❌ [authService] Register error:', error);
    console.error('❌ [authService] Error response:', error.response?.data);
    console.error('❌ [authService] Error status:', error.response?.status);
    
    // CASE 1: Nếu lỗi là "Email already exists" (409) → throw error rõ ràng
    if (error.response?.status === 409 || 
        error.response?.data?.message?.includes('Email already exists') ||
        error.response?.data?.error?.code === 'EMAIL_EXISTS') {
      throw new Error('Email already exists');
    }
    
    // Các lỗi khác
    throw new Error(
      error.response?.data?.message || 
      error.response?.data?.error?.details?.[0] || 
      'Đăng ký thất bại'
    );
  }
};

/**
 * Đăng xuất - ✅ BACKEND CÓ SẴN
 * POST /api/auth/logout
 */
export const logout = async (): Promise<void> => {
  try {
    await axiosClient.post('/api/auth/logout');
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
    const response = await axiosClient.get('/api/auth/sessions');
    const data = response.data as any;
    
    return data.data || data.sessions || [];
  } catch (error: any) {
    console.error('Get sessions error:', error);
    throw new Error(error.response?.data?.message || 'Không thể lấy danh sách sessions');
  }
};

/**
 * Đăng nhập/liên kết với Google
 * LƯU Ý: Backend hiện tại không có endpoint này. Sử dụng initiateGoogleLogin() thay thế.
 * Backend chỉ có: GET /api/auth/google/start và GET /api/auth/google/callback
 */
export const loginWithGoogle = async (credential: string): Promise<AuthResponse> => {
  const response = await axiosClient.post('/api/auth/google', { credential });
  return response.data as AuthResponse;
};

/**
 * Liên kết tài khoản Google với tài khoản hiện tại
 * LƯU Ý: Backend hiện tại không có endpoint này.
 */
export const linkGoogleAccount = async (credential: string, password: string): Promise<AuthResponse> => {
  const response = await axiosClient.post('/api/auth/link-google', { credential, password });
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
      } else if (event.data.type === 'GOOGLE_LOGIN_CANCELLED') {
        console.log('ℹ️ User cancelled Google login');
        popup?.close();
        window.removeEventListener('message', handleMessage);
        // Reject với error đặc biệt để có thể handle khác với error thật
        reject(new Error('USER_CANCELLED'));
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

export const sendForgotPasswordOtp = async (email: string) => {
  try {
    const response = await axiosClient.post("/api/auth/forgot-password/send-otp", { email });
    return response.data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || "Gửi OTP thất bại");
  }
};

/**
 * Xác thực OTP quên mật khẩu
 * POST /api/auth/forgot-password/verify-otp
 */
export const verifyForgotPasswordOtp = async (email: string, otp: string) => {
  try {
    // Gọi đúng đường dẫn verify-otp
    const response = await axiosClient.post("/api/auth/forgot-password/verify-otp", { 
      email, 
      otp 
    });
    return response.data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || "Mã OTP không đúng hoặc đã hết hạn");
  }
};

/**
 * Bước 3: Đặt lại mật khẩu mới
 * POST /api/auth/forgot-password/reset-password
 */
export const resetPasswordWithOtp = async (email: string, resetToken: string, newPassword: string) => {
  try {
    const response = await axiosClient.post("/api/auth/forgot-password/reset-password", {
      email,
      resetToken, // Token nhận được từ bước verify bên trên
      newPassword
    });
    return response.data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || "Đặt lại mật khẩu thất bại");
  }
};

// Export default authService
const authService = {
  loginWithCredentials,
  loginWithMockData,
  registerWithCredentials,
  registerWithMockData,
  logout,
  getSessions,
  loginWithGoogle,
  linkGoogleAccount,
  initiateGoogleLogin,
  sendForgotPasswordOtp,
  verifyForgotPasswordOtp,
  resetPasswordWithOtp,    
};

export default authService;