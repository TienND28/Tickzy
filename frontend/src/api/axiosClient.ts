import axios from "axios";
import { API_BASE_URL } from "../configs/api.config";

// Use REACT_APP_API_BASE if provided, otherwise fall back to API_BASE_URL from configs
// Important: API_BASE_URL (from configs) is the host (e.g. http://localhost:8000) while
// many calls in the app use paths like `/api/auth/...`, so baseURL must NOT include a trailing `/api`.
const baseURL = process.env.REACT_APP_API_BASE || API_BASE_URL || "http://localhost:8000";

const axiosClient = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

// request interceptor: thêm token từ localStorage (nếu có)
axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("auth_token");
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
    console.log('🔐 [axiosClient] Request interceptor - Added Bearer token to headers');
  } else {
    console.warn('⚠️ [axiosClient] Request interceptor - No token found in localStorage');
  }
  console.log('📡 [axiosClient] Request:', {
    method: config.method?.toUpperCase(),
    url: config.url,
    baseURL: config.baseURL,
    fullURL: `${config.baseURL}${config.url}`,
    hasAuth: !!config.headers?.Authorization
  });
  return config;
}, (error) => Promise.reject(error));

// response interceptor: xử lý lỗi 401/403
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Log chi tiết lỗi để debug
    if (error.response) {
      console.error('❌ API Error Response:', {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data,
        url: error.config?.url,
        method: error.config?.method,
      });
      
      // Nếu là lỗi 401 (Unauthorized) hoặc 403 (Forbidden)
      if (error.response.status === 401 || error.response.status === 403) {
        const errorMessage = error.response.data?.message || 'Unauthorized';
        console.error('🔒 Authentication error:', errorMessage);
        
        // Nếu là lỗi session expired hoặc invalid token
        if (errorMessage.includes('token') || errorMessage.includes('session') || errorMessage.includes('expired')) {
          console.warn('⚠️ Token invalid or expired. User may need to login again.');
        }
      }
    } else if (error.request) {
      console.error('❌ API Request Error (no response):', {
        url: error.config?.url,
        method: error.config?.method,
        message: error.message,
      });
    } else {
      console.error('❌ API Error:', error.message);
    }
    
    return Promise.reject(error);
  }
);

export default axiosClient;
