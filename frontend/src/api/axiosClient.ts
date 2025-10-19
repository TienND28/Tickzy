import axios from "axios";

const axiosClient = axios.create({
  baseURL: process.env.REACT_APP_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// (Tuỳ chọn) Log request để debug
axiosClient.interceptors.request.use((config) => {
  console.log("🔹 Request:", `${config.baseURL ?? ""}${config.url ?? ""}`);

  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("❌ API Error:", error);
    throw error;
  }
);

export default axiosClient;
