# Hướng dẫn tích hợp Google Login Backend với Frontend

## ✅ Files đã tạo:

1. **`/frontend/src/configs/api.config.ts`** - Config API toàn cục
2. **`/frontend/src/components/GoogleLoginButton/GoogleLoginButton.tsx`** - Google Login Button
3. **`/frontend/src/components/GoogleLoginButton/GoogleLoginButton.scss`** - Styles
4. **`/frontend/src/pages/GoogleCallbackPage.tsx`** - Callback page nhận response từ BE

---

## 📝 Cần cập nhật thủ công:

### 1. File: `frontend/src/configs/api.config.ts`

**Sửa lỗi ESLint (dòng 71-76):**

Thay:
```typescript
export default {
  BASE_URL: API_BASE_URL,
  ENDPOINTS: API_ENDPOINTS,
  CONFIG: API_CONFIG,
  getAuthHeader,
};
```

Bằng:
```typescript
const apiConfig = {
  BASE_URL: API_BASE_URL,
  ENDPOINTS: API_ENDPOINTS,
  CONFIG: API_CONFIG,
  getAuthHeader,
};

export default apiConfig;
```

---

### 2. File: `frontend/src/api/axiosClient.ts`

**Import API config (thêm ở đầu file):**
```typescript
import { API_BASE_URL, getAuthHeader } from '../configs/api.config';
```

**Thay đổi baseURL:**
```typescript
const axiosClient = axios.create({
  baseURL: API_BASE_URL + '/api',
  headers: {
    "Content-Type": "application/json",
  },
});
```

---

### 3. File: `frontend/src/routes/AppRoutes.tsx`

**Import callback page:**
```typescript
import GoogleCallbackPage from "../pages/GoogleCallbackPage";
```

**Thêm route (bên trong <Routes>):**
```typescript
<Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
```

Ví dụ vị trí:
```typescript
<Routes>
  <Route path="/" element={<Layout />}>
    <Route index element={<HomePage />} />
    <Route path="login" element={<LoginPage />} />
    <Route path="register" element={<RegisterPage />} />
    <Route path="home" element={<HomePage />} />
    <Route path="dashboard" element={<DashboardRouter />} />
  </Route>
  <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
  <Route path="*" element={<Navigate to="/" />} />
</Routes>
```

---

### 4. File: `frontend/src/features/auth/login/LoginPage.tsx`

**Import GoogleLoginButton:**
```typescript
import GoogleLoginButton from '../../../components/GoogleLoginButton/GoogleLoginButton';
```

**Thay thế phần Google Login (dòng 201-211):**

Xóa:
```tsx
<div className="google-login-wrapper">
  <GoogleLogin
    onSuccess={handleGoogleSuccess}
    onError={handleGoogleError}
    theme="filled_blue"
    size="large"
    text="signin_with"
    shape="rectangular"
    logo_alignment="left"
    width="100%"
  />
</div>
```

Thay bằng:
```tsx
<div className="google-login-wrapper">
  <GoogleLoginButton
    onSuccess={({ token, user }) => {
      // Save to Redux
      dispatch(setCredentials({ token, user }));
      
      alert(`Đăng nhập Google thành công! Xin chào ${user.name}`);
      
      // Redirect based on role
      if (user.role === 'admin') {
        navigate('/dashboard');
      } else {
        navigate('/home');
      }
    }}
    onError={(error) => {
      console.error('Google login error:', error);
      alert('Đăng nhập Google thất bại!');
    }}
  />
</div>
```

**Import setCredentials nếu chưa có:**
```typescript
import { loginUser, setCredentials } from "../authSlice";
```

---

### 5. File: `backend/src/controllers/auth.controller.ts`

**Cập nhật callback để redirect về frontend:**

Tìm function `googleCallback` và sửa lại:

```typescript
export const googleCallback = async (req: Request, res: Response) => {
  try {
    const user = req.user as any;
    
    if (!user) {
      return res.redirect('http://localhost:3000/login?error=authentication_failed');
    }

    // Generate JWT token
    const token = generateToken({ id: user.id, email: user.email });
    
    // Encode user data
    const userData = encodeURIComponent(JSON.stringify({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role || 'user',
      avatar: user.picture,
    }));

    // Redirect to frontend callback with token and user data
    res.redirect(`http://localhost:3000/auth/google/callback?token=${token}&user=${userData}`);
  } catch (error) {
    console.error('Google callback error:', error);
    res.redirect('http://localhost:3000/login?error=server_error');
  }
};
```

---

## 🚀 Cách sử dụng:

### Backend Setup:
1. Đảm bảo backend đang chạy: `npm run dev` (port 5000)
2. Google OAuth credentials đã config đúng trong `.env`
3. Callback URL: `http://localhost:8000/api/auth/google/callback`

### Frontend Setup:
1. Update các file theo hướng dẫn trên
2. Start frontend: `npm start` (port 3000)
3. Test Google Login button trên Login page

### Flow hoạt động:
```
1. User click "Đăng nhập với Google"
   ↓
2. Popup mở URL: http://localhost:8000/api/auth/google/start
   ↓
3. User chọn Google account
   ↓
4. BE xử lý và redirect về: http://localhost:3000/auth/google/callback?token=...&user=...
   ↓
5. GoogleCallbackPage nhận token & user
   ↓
6. Post message về parent window (nếu popup)
   ↓
7. LoginPage nhận message, save token, redirect user
```

---

## 🎨 Styling:

Google Login Button đã được style đẹp với:
- Google logo SVG chính thức
- Hover effects
- Loading state
- Responsive mobile

---

## 🔧 Troubleshooting:

### CORS Error?
Backend cần enable CORS cho `http://localhost:3000`

### Popup bị block?
Browser có thể block popup, user cần allow

### Token không save?
Check localStorage trong DevTools

---

## 📦 Package cần cài (nếu chưa có):

```bash
# Frontend
npm install @react-oauth/google

# Backend  
npm install passport passport-google-oauth20
```

---

## ✨ Bonus: Xóa Google OAuth old package

Nếu không muốn dùng `@react-oauth/google` nữa:

```bash
npm uninstall @react-oauth/google
```

Xóa import trong LoginPage.tsx:
```typescript
// import { GoogleLogin, CredentialResponse } from "@react-oauth/google";
```

---

Done! 🎉
