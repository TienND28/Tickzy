import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { loginWithCredentials, registerWithCredentials, logout as logoutService, initiateGoogleLogin } from "../../services/authService";
import { normalizeRole } from "../../utils/roleUtils";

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
    role?: 'admin' | 'organizer' | 'attendee';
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
    role?: 'admin' | 'organizer' | 'attendee';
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
// Đăng ký tài khoản với Backend API - SỬ DỤNG API THẬT
// -----------------------------
const registerUser = createAsyncThunk<AuthResponse, { name: string; email: string; password: string }>(
  "auth/registerUser",
  async (
    payload: { name: string; email: string; password: string },
    { rejectWithValue }
  ) => {
    try {
      const result = await registerWithCredentials(payload.name, payload.email, payload.password);
      return result;
    } catch (err: any) {
      const errorMessage = err.message || "Đã xảy ra lỗi khi đăng ký";
      return rejectWithValue(errorMessage);
    }
  }
);

// -----------------------------
// Đăng nhập bằng Google với Backend API - SỬ DỤNG API THỰC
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
      console.log('🚪 [authSlice] Logging out - clearing all auth data...');
      
      // Gọi logout service để xóa token trên backend
      logoutService().catch(err => console.error('Logout service error:', err));
      
      // Clear Redux state
      state.token = null;
      state.user = null;
      state.status = "idle";
      state.isAuthenticated = false;
      state.error = null;
      
      // Xóa tất cả localStorage liên quan đến auth
      localStorage.removeItem("auth_token");
      localStorage.removeItem("auth_user");
      
      // Xóa các localStorage khác liên quan đến Google login
      localStorage.removeItem('google_login_pending_token');
      localStorage.removeItem('google_login_pending_user');
      localStorage.removeItem('google_login_pending_time');
      localStorage.removeItem('google_login_popup_active');
      localStorage.removeItem('google_login_popup_timestamp');
      sessionStorage.removeItem('pending_google_email');
      
      console.log('✅ [authSlice] Logout completed - all auth data cleared');
    },
    setCredentials(state, action: PayloadAction<{ token: string; user?: any }>) {
      state.token = action.payload.token;
      state.user = action.payload.user ?? state.user;
      state.isAuthenticated = true;
      // Xóa localStorage cũ trước để đảm bảo lấy role mới nhất
      localStorage.removeItem("auth_token");
      localStorage.removeItem("auth_user");
      // Lưu token và user mới
      localStorage.setItem("auth_token", action.payload.token);
      if (action.payload.user) {
        localStorage.setItem("auth_user", JSON.stringify(action.payload.user));
        console.log('💾 [authSlice.setCredentials] User role saved:', action.payload.user.role);
      }
    },
  },
  extraReducers(builder) {

    // --- BACKEND LOGIN ---
    builder
      .addCase(loginUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.token = action.payload.token;
        
        // QUAN TRỌNG: Đảm bảo role được normalize đúng
        // action.payload.user đã được normalize trong loginWithCredentials
        const user = action.payload.user;
        if (user) {
          // Double check: normalize role một lần nữa để đảm bảo
          const backendRole = (user as any).role;
          const normalizedRole = normalizeRole(backendRole);
          
          state.user = { ...user, role: normalizedRole };
          console.log('💾 [authSlice] User role normalized and saved:', {
            originalRole: backendRole,
            normalizedRole: normalizedRole
          });
        } else {
          state.user = null;
        }
        
        state.isAuthenticated = true;
        
        // Xóa localStorage cũ trước để đảm bảo lấy role mới nhất
        localStorage.removeItem("auth_token");
        localStorage.removeItem("auth_user");
        
        // Lưu token và user mới với role đã normalize
        localStorage.setItem("auth_token", action.payload.token);
        if (state.user) {
          localStorage.setItem("auth_user", JSON.stringify(state.user));
        }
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
// <<<<<<< HEAD
//         state.token = action.payload.token || null;
//         state.user = action.payload.user ?? null;
//         state.isAuthenticated = Boolean(action.payload.token);

//         if (action.payload.token) {
//           localStorage.setItem("auth_token", action.payload.token);
//           if (action.payload.user) {
//             localStorage.setItem("auth_user", JSON.stringify(action.payload.user));
//           }
//         } else {
//           localStorage.removeItem("auth_token");
//           localStorage.removeItem("auth_user");
//         }
// =======
        // Register không trả token => không tự đăng nhập
        state.token = null;
        state.user = null;
        state.isAuthenticated = false;
          localStorage.removeItem("auth_token");
          localStorage.removeItem("auth_user");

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
export { loginUser, registerUser, loginWithGoogle };
export default authSlice.reducer;
