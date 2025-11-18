// Import existing mock users (keeping your admin/organizer data)
import { mockUsers } from '../mocks/users';

// Environment-based configuration
const ENV = process.env.NODE_ENV || 'development';

// Base URLs for different environments
const API_BASE_URLS = {
  development: 'http://localhost:8000',
  production: 'https://your-production-api.com', // Update this when deploying
  staging: 'https://your-staging-api.com',
};

// Current base URL
export const API_BASE_URL = API_BASE_URLS[ENV as keyof typeof API_BASE_URLS] || API_BASE_URLS.development;

// API Endpoints 
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: `${API_BASE_URL}/api/auth/login`,
    REGISTER: `${API_BASE_URL}/api/auth/register`,
    GOOGLE_START: `${API_BASE_URL}/api/auth/google/start`,
    GOOGLE_CALLBACK: `${API_BASE_URL}/api/auth/google/callback`,
    LOGOUT: `${API_BASE_URL}/api/auth/logout`,
    SESSIONS: `${API_BASE_URL}/api/auth/sessions`,
    REFRESH_TOKEN: `${API_BASE_URL}/api/auth/refresh`,
    FORGOT_PASSWORD: `${API_BASE_URL}/api/auth/forgot-password`,
    VERIFY_RESET_TOKEN: `${API_BASE_URL}/api/auth/verify-reset-token`,
    RESET_PASSWORD: `${API_BASE_URL}/api/auth/reset-password`,
    VERIFY_EMAIL: `${API_BASE_URL}/api/email/verify`,
  },
  
  // User endpoints - ✅ BACKEND CÓ SẴN
  USER: {
    PROFILE: `${API_BASE_URL}/api/user/profile`,               // Backend có sẵn
    UPDATE: `${API_BASE_URL}/api/user/profile`,                // PUT /api/user/profile
  },
  
  // Admin endpoints - ✅ BACKEND CÓ SẴN
  ADMIN: {
    USERS: `${API_BASE_URL}/api/admin/users`,                  // Backend có sẵn
    ORGANIZATIONS: `${API_BASE_URL}/api/admin/organizations`,  // Backend có sẵn  
    EVENTS: `${API_BASE_URL}/api/admin/events`,                // Backend có sẵn
  },
  
  // Organizer endpoints - ✅ BACKEND CÓ SẴN
  ORGANIZER: {
    ORGANIZATIONS: `${API_BASE_URL}/api/organizer/organizations`, // Backend có sẵn
    // Lưu ý: Organizer events sử dụng chung endpoint /api/events với protectRoute
    // Backend sẽ tự động filter theo organizer hiện tại dựa trên token
  },
  
  // Event endpoints - ✅ BACKEND CÓ SẴN
  EVENTS: {
    PUBLIC: `${API_BASE_URL}/api/events`,                      // Backend có sẵn
    DETAIL: (id: string) => `${API_BASE_URL}/api/events/${id}`,
    CREATE: `${API_BASE_URL}/api/events`,
    UPDATE: (id: string) => `${API_BASE_URL}/api/events/${id}`,
    DELETE: (id: string) => `${API_BASE_URL}/api/events/${id}`,
  },
  
  // Event Types endpoints - ✅ BACKEND CÓ SẴN
  EVENT_TYPES: {
    LIST: `${API_BASE_URL}/api/event-types`,                   // Backend có sẵn
    DETAIL: (id: string) => `${API_BASE_URL}/api/event-types/${id}`,
    CREATE: `${API_BASE_URL}/api/event-types`,
    UPDATE: (id: string) => `${API_BASE_URL}/api/event-types/${id}`,
    DELETE: (id: string) => `${API_BASE_URL}/api/event-types/${id}`,
  },
  
  // Venue endpoints - ✅ BACKEND CÓ SẴN
  VENUES: {
    LIST: `${API_BASE_URL}/api/venues`,                        // Backend có sẵn
    DETAIL: (id: string) => `${API_BASE_URL}/api/venues/${id}`,
    CREATE: `${API_BASE_URL}/api/venues`,
    UPDATE: (id: string) => `${API_BASE_URL}/api/venues/${id}`,
    DELETE: (id: string) => `${API_BASE_URL}/api/venues/${id}`,
  },
  
  // Email endpoints - ✅ BACKEND CÓ SẴN
  EMAIL: {
    SEND_VERIFICATION: `${API_BASE_URL}/api/email/send-verification`,  // Backend có sẵn
    VERIFY: (token: string) => `${API_BASE_URL}/api/email/verify/${token}`,  // Backend có sẵn
  },
};

// API Configuration
export const API_CONFIG = {
  timeout: 30000, // 30 seconds
  headers: {
    'Content-Type': 'application/json',
  },
};

// Helper function to get auth header
export const getAuthHeader = () => {
  const token = localStorage.getItem('auth_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// OTP Storage (in real app, use Redis or database)
const otpStorage: Record<string, { 
  code: string; 
  expiry: number; 
  attempts: number; 
  type: 'registration' | 'password_reset' 
}> = {};

// Enhanced Auth API with unified logic
export const authAPI = {
  // 1. Check if email exists in system (for both registration and password reset)
  async checkEmailExists(email: string) {
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const user = mockUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
    
    return {
      success: true,
      exists: !!user,
      user: user ? {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        isGoogleUser: false // Since your mock users are regular accounts
      } : null
    };
  },

  // 2. Send OTP for registration (only if email doesn't exist)
  async sendRegistrationOTP(email: string) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Check if email already exists
    const existingUser = mockUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
    
    if (existingUser) {
      throw new Error('Email này đã được đăng ký. Vui lòng đăng nhập hoặc sử dụng email khác.');
    }
    
    // Generate OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    otpStorage[email] = {
      code: otpCode,
      expiry: Date.now() + 5 * 60 * 1000, // 5 minutes
      attempts: 0,
      type: 'registration'
    };
    
    console.log(`📧 Registration OTP for ${email}: ${otpCode}`);
    
    return {
      success: true,
      message: 'Mã OTP đã được gửi đến email của bạn',
      demoOTP: otpCode // Remove in production
    };
  },

  // 3. Verify OTP for registration
  async verifyRegistrationOTP(email: string, otp: string) {
    await new Promise(resolve => setTimeout(resolve, 800));

    const storedOTP = otpStorage[email];
    if (!storedOTP || storedOTP.type !== 'registration') {
      throw new Error('Không tìm thấy mã OTP. Vui lòng yêu cầu gửi lại.');
    }

    if (Date.now() > storedOTP.expiry) {
      delete otpStorage[email];
      throw new Error('Mã OTP đã hết hạn. Vui lòng yêu cầu gửi lại.');
    }

    if (storedOTP.attempts >= 3) {
      delete otpStorage[email];
      throw new Error('Bạn đã nhập sai quá nhiều lần. Vui lòng yêu cầu gửi lại mã OTP.');
    }

    if (storedOTP.code !== otp) {
      storedOTP.attempts++;
      throw new Error(`Mã OTP không đúng. Còn lại ${3 - storedOTP.attempts} lần thử.`);
    }

    // OTP is correct
    delete otpStorage[email];
    
    return {
      success: true,
      message: 'Xác thực email thành công! Bạn có thể hoàn tất đăng ký.'
    };
  },

  // 4. Send OTP for password reset (only if email exists)
  async sendPasswordResetOTP(email: string) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Check if email exists in system
    const user = mockUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      throw new Error('Email không tồn tại trong hệ thống');
    }
    
    // Generate OTP for password reset
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    otpStorage[email] = {
      code: otpCode,
      expiry: Date.now() + 5 * 60 * 1000, // 5 minutes
      attempts: 0,
      type: 'password_reset'
    };
    
    console.log(`📧 Password Reset OTP for ${email}: ${otpCode}`);
    
    return {
      success: true,
      message: 'Mã OTP đã được gửi đến email của bạn',
      demoOTP: otpCode // Remove in production
    };
  },

  // 5. Verify OTP and reset password (combined step)
  async verifyOTPAndResetPassword(email: string, otp: string, newPassword: string, confirmPassword: string) {
    await new Promise(resolve => setTimeout(resolve, 1200));

    // Validate passwords match
    if (newPassword !== confirmPassword) {
      throw new Error('Mật khẩu xác nhận không khớp');
    }

    if (newPassword.length < 6) {
      throw new Error('Mật khẩu phải có ít nhất 6 ký tự');
    }

    const storedOTP = otpStorage[email];
    if (!storedOTP || storedOTP.type !== 'password_reset') {
      throw new Error('Không tìm thấy mã OTP. Vui lòng yêu cầu gửi lại.');
    }

    if (Date.now() > storedOTP.expiry) {
      delete otpStorage[email];
      throw new Error('Mã OTP đã hết hạn. Vui lòng yêu cầu gửi lại.');
    }

    if (storedOTP.attempts >= 3) {
      delete otpStorage[email];
      throw new Error('Bạn đã nhập sai quá nhiều lần. Vui lòng yêu cầu gửi lại mã OTP.');
    }

    if (storedOTP.code !== otp) {
      storedOTP.attempts++;
      throw new Error(`Mã OTP không đúng. Còn lại ${3 - storedOTP.attempts} lần thử.`);
    }

    // OTP is correct - update password (in real app, hash the password)
    const user = mockUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (user) {
      user.password = newPassword; // In production, hash this!
    }
    
    delete otpStorage[email];
    console.log('🔑 Password updated successfully for:', email);
    
    return {
      success: true,
      message: 'Mật khẩu đã được cập nhật thành công!'
    };
  },
  // Forgot password
  async forgotPassword(email: string) {
    // TODO: Replace with actual API call
    // const response = await fetch(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, {
    //   method: 'POST',
    //   headers: API_CONFIG.headers,
    //   body: JSON.stringify({ email })
    // });

    // Mock implementation
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const validEmails = ['admin@gmail.com', 'user@gmail.com', 'test@example.com', 'admin', 'user'];
    if (!validEmails.includes(email.toLowerCase())) {
      throw new Error('Email không tồn tại trong hệ thống');
    }

    // Generate mock token for demo
    const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
    console.log(`Mock: Reset URL would be: ${window.location.origin}/reset-password?token=${token}&email=${encodeURIComponent(email)}`);
    
    return { success: true, message: 'Link đặt lại mật khẩu đã được gửi đến email của bạn' };
  },

  // Verify reset token
  async verifyResetToken(token: string) {
    // TODO: Replace with actual API call
    // const response = await fetch(API_ENDPOINTS.AUTH.VERIFY_RESET_TOKEN, {
    //   method: 'POST',
    //   headers: API_CONFIG.headers,
    //   body: JSON.stringify({ token })
    // });

    // Mock implementation
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    if (!token || token.length < 10) {
      throw new Error('Token không hợp lệ hoặc đã hết hạn');
    }
    
    return { success: true, data: { email: 'user@example.com' } };
  },

  // Reset password
  async resetPassword(token: string, password: string) {
    // TODO: Replace with actual API call
    // const response = await fetch(API_ENDPOINTS.AUTH.RESET_PASSWORD, {
    //   method: 'POST',
    //   headers: API_CONFIG.headers,
    //   body: JSON.stringify({ token, password })
    // });

    // Mock implementation
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    if (!token || !password) {
      throw new Error('Thông tin không hợp lệ');
    }
    
    console.log('Mock: Password reset successful');
    return { success: true, message: 'Mật khẩu đã được đặt lại thành công' };
  },

  // Verify email
  async verifyEmail(token: string) {
    if (!token || token.length < 10) {
      throw new Error('Token xác thực không hợp lệ');
    }

    try {
      console.log('🔐 [authAPI.verifyEmail] Calling backend API:', API_ENDPOINTS.AUTH.VERIFY_EMAIL);
      console.log('🔐 [authAPI.verifyEmail] Token length:', token.length);
      
      // Backend expects GET request with token as URL parameter: /api/email/verify/:token
      // Nếu backend redirect (auto-login), cần xử lý redirect manually
      const response = await fetch(`${API_ENDPOINTS.AUTH.VERIFY_EMAIL}/${encodeURIComponent(token)}`, {
        method: 'GET',
        headers: API_CONFIG.headers,
        redirect: 'manual', // Không follow redirect tự động để kiểm tra
      });

      console.log('🔐 [authAPI.verifyEmail] Response status:', response.status);
      console.log('🔐 [authAPI.verifyEmail] Response type:', response.type);

      // Nếu backend redirect (status 301, 302, 303, 307, 308), có nghĩa là backend đã tự động login
      if (response.status >= 300 && response.status < 400) {
        console.log('✅ [authAPI.verifyEmail] Backend redirected (auto-login detected)');
        
        // Lấy Location header từ response
        const location = response.headers.get('Location');
        if (location) {
          console.log('✅ [authAPI.verifyEmail] Redirect location:', location);
          // Backend đã redirect về /auth/google/callback với token
          // Manually redirect window.location
          window.location.href = location;
          
          const redirectError: any = new Error('Backend redirected (auto-login)');
          redirectError.isRedirect = true;
          throw redirectError;
        }
      }

      // Nếu response type là 'opaqueredirect' (CORS redirect), backend đã redirect
      if (response.type === 'opaqueredirect') {
        console.log('✅ [authAPI.verifyEmail] Backend redirected (CORS)');
        // Backend đã redirect, window.location sẽ được browser tự động redirect
        const redirectError: any = new Error('Backend redirected (auto-login)');
        redirectError.isRedirect = true;
        throw redirectError;
      }

      // Nếu không redirect, parse JSON response
      const data = await response.json();
      console.log('🔐 [authAPI.verifyEmail] Response data:', data);

      if (!response.ok) {
        console.error('❌ [authAPI.verifyEmail] API error:', data);
        throw new Error(data.message || 'Xác thực email thất bại');
      }

      // Backend returns { status: true/false, message: string }
      if (data.status) {
        console.log('✅ [authAPI.verifyEmail] Email verified successfully');
        return { success: true, message: data.message || 'Email đã được xác thực thành công' };
      } else {
        console.error('❌ [authAPI.verifyEmail] Verification failed:', data);
        throw new Error(data.message || 'Xác thực email thất bại');
      }
    } catch (error: any) {
      // Nếu là redirect error, không log như error thông thường
      if (error.isRedirect) {
        console.log('✅ [authAPI.verifyEmail] Backend auto-login redirect detected');
        throw error;
      }
      
      console.error('❌ [authAPI.verifyEmail] Error:', error);
      console.error('❌ [authAPI.verifyEmail] Error message:', error.message);
      throw new Error(error.message || 'Không thể xác thực email. Vui lòng thử lại sau.');
    }
  },

  // Register user without auto-login
  async registerUserOnly(userData: { name: string; email: string; password: string }) {
    // TODO: Replace with actual API call when backend is ready
    
    // Mock implementation
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Check if email already exists
    const existingUser = mockUsers.find(u => u.email === userData.email);
    if (existingUser) {
      throw new Error('Email đã được sử dụng');
    }
    
    // Create new user without returning token (no auto-login)
    const newUser = {
      id: `${mockUsers.length + 1}`,
      email: userData.email,
      password: userData.password,
      name: userData.name,
      role: 'attendee' as const, // Default role for new users
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(userData.name)}&background=random`
    };
    
    // Add to mock users array
    mockUsers.push(newUser);
    
    console.log('Mock: User registered successfully:', { 
      id: newUser.id, 
      email: newUser.email, 
      name: newUser.name 
    });
    
    return { 
      success: true, 
      message: 'Đăng ký thành công',
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        role: newUser.role
      }
    };
  }
};

// Export for easy access
const apiConfig = {
  BASE_URL: API_BASE_URL,
  ENDPOINTS: API_ENDPOINTS,
  CONFIG: API_CONFIG,
  getAuthHeader,
  authAPI, // Add the enhanced auth API
};

export default apiConfig;
