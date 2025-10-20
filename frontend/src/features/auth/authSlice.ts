import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import axiosClient from '../../api/axiosClient';

interface User { id: string; email: string; name?: string; }

interface AuthState {
  token: string | null;
  user: User | null;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = { token: null, user: null, loading: false, error: null };

// mock login thunk (will call backend when ready)
export const login = createAsyncThunk(
  'auth/login',
  async (payload: { email: string; password: string }, { rejectWithValue }) => {
    try {
      // Try real endpoint (if backend exists)
      const res = await axiosClient.post('/auth/login', payload);
      return res.data;
    } catch (err: any) {
      // fallback: simulate success for certain credentials
      const { email, password } = payload;
      if (email === 'user1@example.com' && password === 'password1') {
        return { token: btoa('demo-token'), user: { id: '1', email, name: 'Demo User' } };
      }
      return rejectWithValue(err.response?.data?.message || 'Invalid credentials');
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action: PayloadAction<{ token: string; user: User }>) {
      state.token = action.payload.token;
      state.user = action.payload.user;
    },
    clearError(state) { state.error = null; },
    logout(state) { state.token = null; state.user = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(login.fulfilled, (state, action: PayloadAction<any>) => {
        state.loading = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
      })
      .addCase(login.rejected, (state, action: any) => {
        state.loading = false;
        state.error = action.payload ?? action.error?.message ?? 'Login failed';
      });
  },
});

export const { setCredentials, clearError, logout } = authSlice.actions;
export default authSlice.reducer;
