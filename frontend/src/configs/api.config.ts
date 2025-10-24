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
  // Auth endpoints
  AUTH: {
    LOGIN: `${API_BASE_URL}/api/auth/login`,
    REGISTER: `${API_BASE_URL}/api/auth/register`,
    GOOGLE_START: `${API_BASE_URL}/api/auth/google/start`,
    GOOGLE_CALLBACK: `${API_BASE_URL}/api/auth/google/callback`,
    LOGOUT: `${API_BASE_URL}/api/auth/logout`,
    REFRESH_TOKEN: `${API_BASE_URL}/api/auth/refresh`,
    FORGOT_PASSWORD: `${API_BASE_URL}/api/auth/forgot-password`,
    VERIFY_RESET_TOKEN: `${API_BASE_URL}/api/auth/verify-reset-token`,
    RESET_PASSWORD: `${API_BASE_URL}/api/auth/reset-password`,
    VERIFY_EMAIL: `${API_BASE_URL}/api/auth/verify-email`,
  },
  
  // User endpoints
  USER: {
    PROFILE: `${API_BASE_URL}/api/user/profile`,
    UPDATE: `${API_BASE_URL}/api/user/update`,
    DELETE: `${API_BASE_URL}/api/user/delete`,
  },
  
  // Event endpoints (for future)
  EVENT: {
    LIST: `${API_BASE_URL}/api/events`,
    DETAIL: (id: string) => `${API_BASE_URL}/api/events/${id}`,
    CREATE: `${API_BASE_URL}/api/events`,
    UPDATE: (id: string) => `${API_BASE_URL}/api/events/${id}`,
    DELETE: (id: string) => `${API_BASE_URL}/api/events/${id}`,
  },
  
  // Ticket endpoints (for future)
  TICKET: {
    LIST: `${API_BASE_URL}/api/tickets`,
    PURCHASE: `${API_BASE_URL}/api/tickets/purchase`,
    MY_TICKETS: `${API_BASE_URL}/api/tickets/my-tickets`,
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

// Mock API functions for password reset (replace with real API calls in production)
export const authAPI = {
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
    // TODO: Replace with actual API call
    // const response = await fetch(API_ENDPOINTS.AUTH.VERIFY_EMAIL, {
    //   method: 'POST',
    //   headers: API_CONFIG.headers,
    //   body: JSON.stringify({ token })
    // });

    // Mock implementation
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    if (!token || token.length < 10) {
      throw new Error('Token xác thực không hợp lệ');
    }
    
    return { success: true, message: 'Email đã được xác thực thành công' };
  }
};

// Export for easy access
const apiConfig = {
  BASE_URL: API_BASE_URL,
  ENDPOINTS: API_ENDPOINTS,
  CONFIG: API_CONFIG,
  getAuthHeader,
};

export default apiConfig;
