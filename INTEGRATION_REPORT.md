# Báo cáo Kết Nối Frontend ↔ Backend

## Tổng quan
- Backend Express chạy tại `http://localhost:8000` với các route chính dưới `/api` (auth, events, admin, organizer, venues, email ...).
- Frontend React đã được cấu hình dùng `axiosClient` với `baseURL` động (`REACT_APP_API_BASE` hoặc `API_BASE_URL`).
- Các service chính (`eventService`, `venueService`, `adminService`, ... ) đều gọi trực tiếp API backend và đã phản hồi đúng định dạng `{ status, data }`.

## Trạng thái tích hợp theo chức năng
| Nhóm | Endpoint Backend | Frontend sử dụng | Trạng thái |
| --- | --- | --- | --- |
| Đăng nhập | `POST /api/auth/login` | `authService.loginWithCredentials` + `authSlice.loginUser` | ✅ Hoạt động (nhận JWT, normalize role) |
| Đăng ký | `POST /api/auth/register` | `RegisterPage` + `authSlice.registerUser` | ✅ Đã bỏ OTP mock, gửi request trực tiếp, lưu thông báo xác thực email |
| Google OAuth | `/api/auth/google/*` + `/auth/google/callback` | `authService.initiateGoogleLogin`, `GooglePendingPage` | ✅ Hoạt động, xử lý redirect và token từ backend |
| Danh sách sự kiện | `GET /api/events`, `/api/events/:id`, `/api/admin/events` | `eventService` | ✅ |
| Địa điểm (Venue) | `GET/POST/PUT/DELETE /api/venues` | `venueService` | ✅ |
| Email xác thực | `POST /api/email/send-verification`, `GET /api/email/verify/:token` | `ForgotPasswordPage` (gửi yêu cầu), `GooglePendingPage` (redirect verify) | ✅ |
| Quản trị người dùng/tổ chức | `/api/admin/*`, `/api/organizer/*` | tương ứng trong `services` | ✅ |
| Quên/đặt lại mật khẩu | (Chưa có API backend) | `ForgotPasswordPage`, `ResetPasswordPage` | ⚠️ Đã chuyển sang chế độ thông báo + gửi email xác thực, chờ backend bổ sung |

## Các thay đổi chính để khớp backend
1. **Loại bỏ mock OTP / mockUsers**
   - Xoá `authAPI` và mọi logic OTP trong `src/configs/api.config.ts`.
   - `RegisterPage` giờ gửi form trực tiếp tới `/api/auth/register`, lưu token/tên người dùng từ backend và hiện hướng dẫn xác thực email.
2. **Đồng bộ Redux sau đăng ký**
   - `authSlice` chỉ set `isAuthenticated` khi backend trả token, tránh trạng thái đăng nhập giả.
3. **Cập nhật UX Quên/Đặt lại mật khẩu**
   - `ForgotPasswordPage` chuyển sang gọi `sendVerificationEmail` (API thật) và giải thích quy trình thủ công hiện tại.
   - `ResetPasswordPage` hiển thị thông báo "tính năng đang triển khai" kèm liên kết hỗ trợ.
4. **Dọn dẹp import dư thừa**
   - Gỡ `authAPI` ở `GooglePendingPage`, `useNavigate`/`SuccessPopup` khỏi `RegisterPage`.

## Khoảng trống & khuyến nghị
- **API đặt lại mật khẩu**: Backend chưa có `POST /api/auth/forgot-password` & `POST /api/auth/reset-password`. Cần bổ sung nếu muốn trải nghiệm đầy đủ.
- **Kiểm soát phiên**: Hiện register không trả token -> frontend lưu mật khẩu tạm ở `sessionStorage`. Khi backend bổ sung flow xác thực tự login, nên thay bằng refresh token + session id.
- **Backend repo**: Thư mục `backend/src/src` báo rất nhiều tệp bị xoá (theo `git status`). Cần làm rõ với team backend trước khi commit để tránh mất mã nguồn.

## Cách kiểm tra nhanh
1. Chạy backend: `cd backend && npm run dev` (đảm bảo `.env` đã cấu hình CORS `CLIENT_URL`).
2. Chạy frontend: `cd frontend && npm start`.
3. Đăng ký tài khoản mới -> nhận thông báo xác thực email.
4. Đăng nhập bằng tài khoản đã tồn tại trong DB để truy cập các module sự kiện, admin...

