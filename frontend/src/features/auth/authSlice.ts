import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { loginWithMockData, loginWithCredentials, registerWithCredentials, registerWithMockData, logout as logoutService, initiateGoogleLogin } from "../../services/authService";

// -----------------------------
// Interfaces
// -----------------------------
interface AuthResponse {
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

// -----------------------------
// Kiểu dữ liệu cho Auth state
// -----------------------------
type AuthState = {
  token: string | null;
  user: { 
    id?: string; 
    name?: string; 
    fullName?: string;
    email?: string;
    role?: 'admin' | 'organizer' | 'user' | 'attendee';
    phone?: string;
    avatar?: string;
    picture?: string;
    birthday?: string;
    gender?: string;
  } | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error?: string | null;
  isAuthenticated: boolean;
};

// -----------------------------
// Trạng thái khởi tạo  
// -----------------------------
const initialState: AuthState = {
  token: localStorage.getItem("auth_token"),
  user: localStorage.getItem("auth_user")
    ? JSON.parse(localStorage.getItem("auth_user")!)
    : null,
  status: "idle",
  error: null,
  isAuthenticated: !!localStorage.getItem("auth_token"),
};

// -----------------------------
// Mock Login - Để test khi backend chưa có API (Giữ lại để fallback)
// -----------------------------
const loginWithMock = createAsyncThunk<AuthResponse, { email: string; password: string }>(
  "auth/loginWithMock",
  async (payload: { email: string; password: string }, { rejectWithValue }) => {
    try {
      const result = await loginWithMockData(payload.email, payload.password);
      return result;
    } catch (err: any) {
      const errorMessage = err.message || "Mock login failed";
      return rejectWithValue(errorMessage);
    }
  }
);

// -----------------------------
// Đăng nhập với Backend API - ✅ SỬ DỤNG API THỰC
// -----------------------------
const loginUser = createAsyncThunk<AuthResponse, { email: string; password: string }>(
  "auth/loginUser",
  async (payload: { email: string; password: string }, { rejectWithValue }) => {
    try {
      const result = await loginWithCredentials(payload.email, payload.password);
      return result;
    } catch (err: any) {
      const errorMessage = err.message || "Đã xảy ra lỗi khi đăng nhập";
      return rejectWithValue(errorMessage);
    }
  }
);

// -----------------------------
// Đăng ký tài khoản với Backend API - ✅ SỬ DỤNG API THỰC
// Có fallback sang mock data nếu API fail
// -----------------------------
const registerUser = createAsyncThunk<AuthResponse, { name: string; email: string; password: string; useMock?: boolean }>(
  "auth/registerUser",
  async (
    payload: { name: string; email: string; password: string; useMock?: boolean },
    { rejectWithValue }
  ) => {
    try {
      // Nếu useMock = true, dùng mock data trực tiếp (cho admin/user accounts)
      if (payload.useMock) {
        console.log('📝 Using mock data for register');
        const result = await registerWithMockData(payload.name, payload.email, payload.password);
        return result;
      }
      
      // Thử dùng API thực trước
    try {
      const result = await registerWithCredentials(payload.name, payload.email, payload.password);
        
        // Nếu backend không trả về token (cần verify email), KHÔNG fallback sang mock
        // Trả về result với token rỗng - user cần verify email trước
        if (!result.token || result.token.trim() === '') {
          console.log('✅ Backend register thành công nhưng chưa có token - user cần verify email trước');
          // Trả về result với token rỗng - không fallback sang mock
          return result;
        }
        
      return result;
      } catch (apiError: any) {
        // Nếu API fail, chỉ fallback sang mock nếu useMock = true
        if (payload.useMock) {
        console.log('⚠️ API register failed, fallback sang mock data:', apiError.message);
        const mockResult = await registerWithMockData(payload.name, payload.email, payload.password);
        return mockResult;
        }
        // Nếu không dùng mock, throw error
        throw apiError;
      }
    } catch (err: any) {
      const errorMessage = err.message || "Đã xảy ra lỗi khi đăng ký";
      return rejectWithValue(errorMessage);
    }
  }
);

// -----------------------------
// Đăng nhập bằng Google với Backend API - ✅ SỬ DỤNG API THỰC
// -----------------------------
const loginWithGoogle = createAsyncThunk<AuthResponse, void>(
  "auth/loginWithGoogle",
  async (_, { rejectWithValue }) => {
    try {
      const result = await initiateGoogleLogin();
      return result;
    } catch (err: any) {
      const errorMessage = err.message || "Đăng nhập Google thất bại";
      return rejectWithValue(errorMessage);
    }
  }
);

// ===========================
// Cập nhật thông tin người dùng
// ===========================
export const updateUserProfile = createAsyncThunk(
  "auth/updateUserProfile",
  async (updatedData: any, { getState }) => {
    const state: any = getState();
    const currentUser = state.auth.user || {};

    // Giả lập cập nhật localStorage
    const newUser = { ...currentUser, ...updatedData };
    localStorage.setItem("auth_user", JSON.stringify(newUser));

    // Giữ nguyên token
    const token = state.auth.token;
    if (token) localStorage.setItem("auth_token", token);

    return newUser;
  }
);

// -----------------------------
// Slice xử lý Auth
// -----------------------------
export const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    logout(state) {
      // Gọi logout service để xóa token trên backend
      logoutService().catch(err => console.error('Logout service error:', err));
      
      state.token = null;
      state.user = null;
      state.status = "idle";
      state.isAuthenticated = false;
      localStorage.removeItem("auth_token");
      localStorage.removeItem("auth_user");
    },
    setCredentials(state, action: PayloadAction<{ token: string; user?: any }>) {
      state.token = action.payload.token;
      state.user = action.payload.user ?? state.user;
      state.isAuthenticated = true;
      localStorage.setItem("auth_token", action.payload.token);
      if (action.payload.user)
        localStorage.setItem("auth_user", JSON.stringify(action.payload.user));
    },
  },
  extraReducers(builder) {
    // --- MOCK LOGIN (Fallback) ---
    builder
      .addCase(loginWithMock.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(loginWithMock.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.token = action.payload.token;
        state.user = action.payload.user ?? null;
        state.isAuthenticated = true;
        localStorage.setItem("auth_token", action.payload.token);
        if (action.payload.user)
          localStorage.setItem("auth_user", JSON.stringify(action.payload.user));
      })
      .addCase(loginWithMock.rejected, (state, action) => {
        state.status = "failed";
        state.error = (action.payload as string) || "Mock login error";
        state.isAuthenticated = false;
      });

    // --- BACKEND LOGIN ---
    builder
      .addCase(loginUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.token = action.payload.token;
        state.user = action.payload.user ?? null;
        state.isAuthenticated = true;
        localStorage.setItem("auth_token", action.payload.token);
        if (action.payload.user)
          localStorage.setItem("auth_user", JSON.stringify(action.payload.user));
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = (action.payload as string) || "Đăng nhập thất bại";
        state.isAuthenticated = false;
      });

    // --- REGISTER ---
    builder
      .addCase(registerUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        
        // CHỈ set credentials nếu có token (backend trả về token)
        // Nếu không có token (cần verify email), KHÔNG set credentials
        if (action.payload.token && action.payload.token.trim() !== '') {
        state.token = action.payload.token;
        state.user = action.payload.user ?? null;
        state.isAuthenticated = true;
        localStorage.setItem("auth_token", action.payload.token);
        if (action.payload.user)
          localStorage.setItem("auth_user", JSON.stringify(action.payload.user));
        } else {
          // Không có token - user cần verify email trước
          // KHÔNG set credentials, KHÔNG đăng nhập tự động
          state.token = null;
          state.user = null;
          state.isAuthenticated = false;
          // Không lưu vào localStorage
        }
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = (action.payload as string) || "Đăng ký thất bại";
        state.isAuthenticated = false;
      });

    // --- GOOGLE LOGIN ---
    builder
      .addCase(loginWithGoogle.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(loginWithGoogle.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.token = action.payload.token;
        state.user = action.payload.user ?? null;
        state.isAuthenticated = true;
        localStorage.setItem("auth_token", action.payload.token);
        if (action.payload.user)
          localStorage.setItem("auth_user", JSON.stringify(action.payload.user));
      })
      .addCase(loginWithGoogle.rejected, (state, action) => {
        state.status = "failed";
        state.error = (action.payload as string) || "Đăng nhập Google thất bại";
        state.isAuthenticated = false;
      });
  },
});

// -----------------------------
// Xuất các action và reducer
// -----------------------------
export const { logout, setCredentials } = authSlice.actions;
// Export thunks để sử dụng trong components
export { loginUser, registerUser, loginWithGoogle, loginWithMock };
export default authSlice.reducer;
