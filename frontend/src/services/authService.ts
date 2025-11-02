import axiosClient from "../api/axiosClient";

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
 * Đăng nhập bằng email/password
 */
export const loginWithCredentials = async (email: string, password: string): Promise<AuthResponse> => {
  const response = await axiosClient.post('/auth/login', { email, password });
  return response.data as AuthResponse;
};

/**
 * Đăng ký tài khoản mới
 */
export const registerWithCredentials = async (name: string, email: string, password: string): Promise<AuthResponse> => {
  const response = await axiosClient.post('/auth/register', { name, email, password });
  return response.data as AuthResponse;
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