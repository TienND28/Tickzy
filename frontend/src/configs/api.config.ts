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
  
  // Notification endpoints - ✅ BACKEND CÓ SẴN
  NOTIFICATIONS: {
    TYPES: `${API_BASE_URL}/api/notifications/types`,              // Backend có sẵn
    TARGETS: `${API_BASE_URL}/api/notifications/targets`,          // Backend có sẵn
    LIST: `${API_BASE_URL}/api/notifications/`,                    // Backend có sẵn
    DETAIL: (id: string) => `${API_BASE_URL}/api/notifications/${id}`,  // Backend có sẵn
    CREATE: `${API_BASE_URL}/api/notifications/`,                   // Backend có sẵn
    UPDATE: (id: string) => `${API_BASE_URL}/api/notifications/${id}`,  // Backend có sẵn
    DELETE: (id: string, force?: boolean) => 
      `${API_BASE_URL}/api/notifications/${id}${force ? '?force=true' : ''}`,  // Backend có sẵn
    RESTORE: (id: string) => `${API_BASE_URL}/api/notifications/${id}/restore`,  // Backend có sẵn
  },
  
  // Chat endpoints - ✅ BACKEND CÓ SẴN
  CHAT: {
    CONVERSATIONS: `${API_BASE_URL}/api/chat/conversations`,
    CREATE_SUPPORT: `${API_BASE_URL}/api/chat/conversations/support`,
    MESSAGES: (conversationId: string) => `${API_BASE_URL}/api/chat/conversations/${conversationId}/messages`,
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

// Export for easy access
const apiConfig = {
  BASE_URL: API_BASE_URL,
  ENDPOINTS: API_ENDPOINTS,
  CONFIG: API_CONFIG,
  getAuthHeader,
};

export default apiConfig;
