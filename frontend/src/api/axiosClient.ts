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
  }
  return config;
}, (error) => Promise.reject(error));

export default axiosClient;
