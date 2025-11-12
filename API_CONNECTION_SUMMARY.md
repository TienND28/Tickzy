# 📊 Tổng hợp Kết nối API và Các Thay đổi Cần Thiết

## ✅ Đã hoàn thành (Frontend)

### Problem 2: Google Login - Xử lý Cancel Case
- ✅ Đã thêm route `/auth/google/error` trong `AppRoutes.tsx`
- ✅ Đã cập nhật `GoogleCallbackPage.tsx` để xử lý các error cases:
  - `access_denied` (user cancel từ Google)
  - `user_cancelled` (backend redirect)
  - Các error khác
- ✅ Frontend đã sẵn sàng nhận error từ backend redirect

**File đã sửa:**
- `frontend/src/routes/AppRoutes.tsx` - Thêm route `/auth/google/error`
- `frontend/src/pages/GoogleCallbackPage.tsx` - Cải thiện error handling

## ⚠️ Cần thay đổi ở Backend

### Problem 1: Verify Email Link trong Register
**Vấn đề:** Hiện tại verify link đang trỏ về `${ENV.API_URL}/api/auth/verify-email?token=${token}` nhưng cần trỏ về `${ENV.CLIENT_URL}/verify-email?token=${token}`

**Cần sửa các file sau:**

1. **`backend/src/controllers/auth/auth.controller.ts`** (dòng 64):
   ```typescript
   // HIỆN TẠI:
   const verifyLink = `${ENV.API_URL}/api/auth/verify-email?token=${token}`;
   
   // CẦN SỬA THÀNH:
   const verifyLink = `${ENV.CLIENT_URL}/verify-email?token=${token}`;
   ```

2. **`backend/src/controllers/auth/authGoogle.controller.ts`** (dòng 87 và 103):
   ```typescript
   // HIỆN TẠI:
   const verifyUrl = `${ENV.API_URL}/api/auth/verify-email?token=${verifyToken}`;
   
   // CẦN SỬA THÀNH:
   const verifyUrl = `${ENV.CLIENT_URL}/verify-email?token=${verifyToken}`;
   ```

### Problem 2: Google Login - Xử lý Cancel Case (Backend)
**Vấn đề:** Backend cần xử lý error cases và redirect về frontend với error parameter

**Cần sửa file:** `backend/src/controllers/auth/authGoogle.controller.ts`

**Thay đổi cần thiết:**

1. **Xử lý error từ Google OAuth (khi user cancel):**
   - Khi Google trả về `error=access_denied` trong query params
   - Backend cần redirect về: `${ENV.CLIENT_URL}/auth/google/error?error=access_denied`

2. **Xử lý khi không có code parameter:**
   - Khi không có `code` parameter (user cancel hoặc error)
   - Backend cần redirect về: `${ENV.CLIENT_URL}/auth/google/error?error=user_cancelled`

**Code backend team đã cung cấp:**
```typescript
return res.redirect(`${ENV.CLIENT_URL}/auth/google/error?${params.toString()}`);
```

**Vị trí cần sửa trong `googleCallback` function:**

```typescript
export async function googleCallback(req: Request, res: Response) {
  const code = req.query.code as string;
  const state = req.query.state as string;
  const error = req.query.error as string; // ✅ THÊM DÒNG NÀY
  const cookieState = req.cookies?.oauth_state as string;

  // ✅ THÊM: Xử lý error từ Google OAuth
  if (error) {
    res.clearCookie("oauth_state");
    const params = new URLSearchParams({ error });
    return res.redirect(`${ENV.CLIENT_URL}/auth/google/error?${params.toString()}`);
  }

  // ✅ THAY ĐỔI: Thay vì return JSON error, redirect về frontend
  if (!code) {
    res.clearCookie("oauth_state");
    const params = new URLSearchParams({ error: 'user_cancelled' });
    return res.redirect(`${ENV.CLIENT_URL}/auth/google/error?${params.toString()}`);
  }

  if (!state || !cookieState || state !== cookieState) {
    res.clearCookie("oauth_state");
    const params = new URLSearchParams({ error: 'invalid_state' });
    return res.redirect(`${ENV.CLIENT_URL}/auth/google/error?${params.toString()}`);
  }

  // ... phần còn lại giữ nguyên
}
```

### ⚠️ VẤN ĐỀ QUAN TRỌNG: Route verify-email chưa được đăng ký

**Vấn đề:** Controller `verifyEmailLink` đã có trong `backend/src/controllers/email/verifyEmail.controller.ts` nhưng route chưa được đăng ký trong `backend/src/routes/auth.route.ts`

**Cần thêm vào `backend/src/routes/auth.route.ts`:**
```typescript
import { verifyEmailLink } from "../controllers/email/verifyEmail.controller";

// Thêm route
router.get("/verify-email", verifyEmailLink);
```

**Lưu ý:** Route này có thể cần redirect về frontend sau khi verify thành công (nếu cần auto-login), nhưng hiện tại controller chỉ trả về JSON response.

## 📋 Trạng thái Kết nối API

### ✅ API đã kết nối và hoạt động:

1. **Auth APIs:**
   - ✅ `POST /api/auth/login` - `authService.loginWithCredentials()`
   - ✅ `POST /api/auth/register` - `authService.registerWithCredentials()`
   - ✅ `GET /api/auth/google/start` - `authService.initiateGoogleLogin()`
   - ✅ `GET /api/auth/google/callback` - Backend xử lý
   - ✅ `POST /api/auth/logout` - `authService.logout()`
   - ✅ `GET /api/auth/sessions` - `authService.getSessions()`
   - ⚠️ `GET /api/auth/verify-email` - Controller có nhưng route chưa đăng ký

2. **User APIs:**
   - ✅ `GET /api/user/profile` - `userService.getUserProfile()`
   - ✅ `PUT /api/user/profile` - `userService.updateUserProfile()`

3. **Admin APIs:**
   - ✅ `GET /api/admin/users` - `adminService.getAllUsers()`
   - ✅ `POST /api/admin/users` - `adminService.createUser()`
   - ✅ `PUT /api/admin/users/:id` - `adminService.updateUser()`
   - ✅ `DELETE /api/admin/users/:id` - `adminService.deleteUser()`
   - ✅ `GET /api/admin/organizations` - `adminService.getAllOrganizations()`
   - ✅ `GET /api/admin/events` - `adminService.getAllEvents()`
   - ✅ `PUT /api/admin/events/:id` - `adminService.approveEvent()`, `rejectEvent()`

4. **Organizer APIs:**
   - ✅ `GET /api/organizer/organizations/mine` - `organizerService.getMyOrganizations()`
   - ✅ `POST /api/organizer/organizations` - `organizerService.createOrganization()`
   - ✅ `PUT /api/organizer/organizations/:id` - `organizerService.updateOrganization()`
   - ✅ `DELETE /api/organizer/organizations/:id` - `organizerService.deleteOrganization()`
   - ✅ `GET /api/organizer/events` - `eventService.getOrganizerEvents()`
   - ✅ `POST /api/organizer/events` - `eventService.createOrganizerEvent()`
   - ✅ `PUT /api/organizer/events/:id` - `eventService.updateOrganizerEvent()`
   - ✅ `DELETE /api/organizer/events/:id` - `eventService.deleteOrganizerEvent()`

5. **Event APIs:**
   - ✅ `GET /api/events` - `eventService.getPublicEvents()`
   - ✅ `POST /api/events` - `eventService.createEvent()`

6. **Event Type APIs:**
   - ✅ `GET /api/event-types` - `eventTypesService.getAllEventTypes()`
   - ✅ `GET /api/event-types/:id` - `eventTypesService.getEventTypeById()`

7. **Venue APIs:**
   - ✅ `GET /api/venues` - `venueService.getAllVenues()`
   - ✅ `GET /api/venues/:id` - `venueService.getVenueById()`
   - ✅ `POST /api/venues` - `venueService.createVenue()`
   - ✅ `PUT /api/venues/:id` - `venueService.updateVenue()`
   - ✅ `DELETE /api/venues/:id` - `venueService.deleteVenue()`

## 🔄 Flow Verify Email (Sau khi backend sửa)

1. User đăng ký → Backend gửi email với link: `${ENV.CLIENT_URL}/verify-email?token=${token}`
2. User click link → Frontend `EmailVerificationPage` nhận token
3. `EmailVerificationPage` redirect đến `/auth/google/pending?token=${token}`
4. `GooglePendingPage` tự động gọi backend API: `GET /api/auth/verify-email?token=${token}`
5. Backend verify email và có thể redirect về frontend với token (nếu cần auto-login)

## 🔄 Flow Google Login Error (Sau khi backend sửa)

1. User click "Login with Google" → Popup mở
2. User cancel hoặc đóng popup → Google redirect về backend với `error=access_denied`
3. Backend nhận error → Redirect về: `${ENV.CLIENT_URL}/auth/google/error?error=access_denied`
4. Frontend `GoogleCallbackPage` nhận error → Xử lý và đóng popup
5. Parent window nhận postMessage → Mở modal login (nếu cần)

## 📝 Tóm tắt

### Frontend (✅ Đã hoàn thành):
- ✅ Route `/auth/google/error` đã được thêm
- ✅ Error handling trong `GoogleCallbackPage` đã được cải thiện
- ✅ Tất cả APIs đã được kết nối và sử dụng đúng

### Backend (⚠️ Cần sửa):
1. ⚠️ Sửa verify email link từ `${ENV.API_URL}/api/auth/verify-email` → `${ENV.CLIENT_URL}/verify-email` (2 chỗ)
2. ⚠️ Thêm route `GET /api/auth/verify-email` vào `auth.route.ts`
3. ⚠️ Sửa `googleCallback` để xử lý error cases và redirect về frontend (sử dụng code backend team đã cung cấp)

## 🚀 Next Steps

1. Backend team cần sửa 3 điểm trên
2. Test lại flow verify email
3. Test lại flow Google login với cancel case
4. Verify tất cả APIs hoạt động đúng

