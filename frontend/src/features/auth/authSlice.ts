import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import axiosClient from "../../api/axiosClient";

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
};

// -----------------------------
// Đăng nhập với Backend API
// -----------------------------
export const loginUser = createAsyncThunk<AuthResponse, { email: string; password: string }>(
  "auth/loginUser",
  async (payload: { email: string; password: string }, { rejectWithValue }) => {
    try {
      // ===========================================
      // BACKEND VERSION - Sử dụng API thực
      // ===========================================
      const res = await axiosClient.post("/auth/login", payload);
      return res.data as AuthResponse;
      // ===========================================
    } catch (err: any) {
      // Handle specific error messages from backend
      const errorMessage = err.response?.data?.message || err.response?.data?.error || "Đã xảy ra lỗi khi đăng nhập";
      return rejectWithValue(errorMessage);
    }
  }
);

// -----------------------------
// Đăng ký tài khoản với Backend API
// -----------------------------
export const registerUser = createAsyncThunk<AuthResponse, { name: string; email: string; password: string }>(
  "auth/registerUser",
  async (
    payload: { name: string; email: string; password: string },
    { rejectWithValue }
  ) => {
    try {
      // ===========================================
      // BACKEND VERSION - Sử dụng API thực
      // ===========================================
      const res = await axiosClient.post("/auth/register", payload);
      return res.data as AuthResponse;
      // ===========================================
    } catch (err: any) {
      // Handle specific error messages from backend
      const errorMessage = err.response?.data?.message || err.response?.data?.error || "Đã xảy ra lỗi khi đăng ký";
      return rejectWithValue(errorMessage);
    }
  }
);

// -----------------------------
// Đăng nhập bằng Google với Backend API
// -----------------------------
export const loginWithGoogle = createAsyncThunk<AuthResponse, string>(
  "auth/loginWithGoogle",
  async (credential: string, { rejectWithValue }) => {
    try {
      // ===========================================
      // BACKEND VERSION - Sử dụng API thực
      // ===========================================
      const res = await axiosClient.post("/auth/google", { credential });
      return res.data as AuthResponse;
      // ===========================================
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.response?.data?.error || "Đăng nhập Google thất bại";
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
      state.token = null;
      state.user = null;
      state.status = "idle";
      localStorage.removeItem("auth_token");
      localStorage.removeItem("auth_user");
    },
    setCredentials(state, action: PayloadAction<{ token: string; user?: any }>) {
      state.token = action.payload.token;
      state.user = action.payload.user ?? state.user;
      localStorage.setItem("auth_token", action.payload.token);
      if (action.payload.user)
        localStorage.setItem("auth_user", JSON.stringify(action.payload.user));
    },
  },
  extraReducers(builder) {
    // --- LOGIN ---
    builder
      .addCase(loginUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.token = action.payload.token;
        state.user = action.payload.user ?? null;
        localStorage.setItem("auth_token", action.payload.token);
        if (action.payload.user)
          localStorage.setItem("auth_user", JSON.stringify(action.payload.user));
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = (action.payload as string) || "Login error";
      });

    // --- REGISTER ---
    builder
      .addCase(registerUser.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.token = action.payload.token;
        state.user = action.payload.user ?? null;
        localStorage.setItem("auth_token", action.payload.token);
        if (action.payload.user)
          localStorage.setItem("auth_user", JSON.stringify(action.payload.user));
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.status = "failed";
        state.error = (action.payload as string) || "Register error";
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
        localStorage.setItem("auth_token", action.payload.token);
        if (action.payload.user)
          localStorage.setItem("auth_user", JSON.stringify(action.payload.user));
      })
      .addCase(loginWithGoogle.rejected, (state, action) => {
        state.status = "failed";
        state.error = (action.payload as string) || "Google login error";
      });
      // --- UPDATE USER PROFILE ---
      builder
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        state.user = action.payload;
        localStorage.setItem("auth_user", JSON.stringify(action.payload));
      });
  },
});

// -----------------------------
// Xuất các action và reducer
// -----------------------------
export const { logout, setCredentials } = authSlice.actions;
export default authSlice.reducer;
