/**
 * API Configuration
 * Centralized API endpoint configuration
 * Change BASE_URL here to update all API calls across the app
 */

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

// Export for easy access
const apiConfig = {
  BASE_URL: API_BASE_URL,
  ENDPOINTS: API_ENDPOINTS,
  CONFIG: API_CONFIG,
  getAuthHeader,
};

export default apiConfig;
