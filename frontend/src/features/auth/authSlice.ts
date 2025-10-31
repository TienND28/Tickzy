import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { mockUsers, MockUser } from "../../mocks/users";
import { jwtDecode } from "jwt-decode";

// TODO: Uncomment dòng này khi backend ready
// import axiosClient from "../../api/axiosClient";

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
// Đăng nhập với Mock Data
// -----------------------------
export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async (payload: { email: string; password: string }, { rejectWithValue }) => {
    try {
      // ===========================================
      // MOCK VERSION - Xóa block này khi có backend
      // ===========================================
      await new Promise(resolve => setTimeout(resolve, 500));
      const user = mockUsers.find(
        u => u.email === payload.email && u.password === payload.password
      );
      if (!user) {
        return rejectWithValue("Email hoặc mật khẩu không đúng!");
      }
      const token = `mock_token_${user.id}_${Date.now()}`;
      return {
        token,
        user: { 
          id: user.id, 
          name: user.name, 
          email: user.email,
          role: user.role,
          phone: user.phone,
          avatar: user.avatar
        }
      };
      // ===========================================
      // END MOCK VERSION
      // ===========================================
      
      // ===========================================
      // BACKEND VERSION - Uncomment khi backend ready
      // ===========================================
      // const res = await axiosClient.post("/auth/login", payload);
      // return res.data;
      // ===========================================
    } catch (err: any) {
      return rejectWithValue("Đã xảy ra lỗi khi đăng nhập");
    }
  }
);

// -----------------------------
// Đăng ký tài khoản với Mock Data
// -----------------------------
export const registerUser = createAsyncThunk(
  "auth/registerUser",
  async (
    payload: { name: string; email: string; password: string },
    { rejectWithValue }
  ) => {
    try {
      // ===========================================
      // MOCK VERSION - Xóa block này khi có backend
      // ===========================================
      await new Promise(resolve => setTimeout(resolve, 500));
      const existingUser = mockUsers.find(u => u.email === payload.email);
      if (existingUser) {
        return rejectWithValue("Email đã được sử dụng!");
      }
      const newUser: MockUser = {
        id: `${mockUsers.length + 1}`,
        email: payload.email,
        password: payload.password,
        name: payload.name,
        role: 'user', // Default role for new users
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(payload.name)}&background=random`
      };
      mockUsers.push(newUser);
      const token = `mock_token_${newUser.id}_${Date.now()}`;
      return {
        token,
        user: { 
          id: newUser.id, 
          name: newUser.name, 
          email: newUser.email,
          role: newUser.role,
          avatar: newUser.avatar
        }
      };
      // ===========================================
      // END MOCK VERSION
      // ===========================================
      
      // ===========================================
      // BACKEND VERSION - Uncomment khi backend ready
      // ===========================================
      // const res = await axiosClient.post("/auth/register", payload);
      // return res.data;
      // ===========================================
    } catch (err: any) {
      return rejectWithValue("Đã xảy ra lỗi khi đăng ký");
    }
  }
);

// -----------------------------
// Đăng nhập bằng Google
// -----------------------------
export const loginWithGoogle = createAsyncThunk(
  "auth/loginWithGoogle",
  async (credential: string, { rejectWithValue }) => {
    try {
      // Decode Google JWT token
      const decoded: any = jwtDecode(credential);
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Tạo user từ Google data
      const user = {
        id: decoded.sub || `google_${Date.now()}`,
        name: decoded.name || "Google User",
        email: decoded.email,
        picture: decoded.picture,
        role: 'user' as const // Default role for Google users
      };
      
      // Tạo fake token
      const token = `google_token_${user.id}_${Date.now()}`;
      
      return { token, user };
      
      // ===========================================
      // BACKEND VERSION - Uncomment khi backend ready
      // ===========================================
      // const res = await axiosClient.post("/auth/google", { credential });
      // return res.data;
      // ===========================================
    } catch (err: any) {
      return rejectWithValue("Đăng nhập Google thất bại");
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
