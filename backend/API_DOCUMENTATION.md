# Authentication API Documentation

## Tổng quan
Hệ thống authentication với các tính năng:
- JWT token với session management
- Bcrypt cho password hashing
- Single device login (một tài khoản chỉ đăng nhập 1 thiết bị)
- Tách biệt logic rõ ràng giữa Controller, Service, và Model

## Cấu trúc thư mục
```
src/
├── controllers/auth/     # Xử lý HTTP requests
├── services/            # Business logic
├── models/              # Database models
├── middlewares/         # Authentication middleware
├── utils/jwt/          # JWT utilities
├── dtos/               # Data Transfer Objects
└── routers/            # Route definitions
```

## API Endpoints

### 1. Đăng nhập
**POST** `/api/auth/login`

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response Success (200):**
```json
{
  "success": true,
  "message": "Đăng nhập thành công",
  "data": {
    "user": {
      "_id": "user_id",
      "fullName": "Tên người dùng",
      "email": "user@example.com",
      "role": "attendee",
      "organization": "Tổ chức"
    },
    "sessionId": "session_1234567890_abc123"
  }
}
```

**Response Error (401):**
```json
{
  "success": false,
  "message": "Email hoặc mật khẩu không chính xác"
}
```

**Response Error (409) - Session exists:**
```json
{
  "success": false,
  "message": "Tài khoản đang được sử dụng ở thiết bị khác. Vui lòng đợi token hết hạn hoặc đăng xuất khỏi thiết bị khác.",
  "code": "SESSION_EXISTS"
}
```

### 2. Đăng xuất
**POST** `/api/auth/logout`

**Headers:**
```
Authorization: Bearer <token>
```
hoặc cookie `jwt`

**Response Success (200):**
```json
{
  "success": true,
  "message": "Đăng xuất thành công"
}
```

### 3. Lấy thông tin user hiện tại
**GET** `/api/auth/me`

**Headers:**
```
Authorization: Bearer <token>
```
hoặc cookie `jwt`

**Response Success (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "user_id",
      "email": "user@example.com",
      "role": "attendee",
      "fullName": "Tên người dùng",
      "organization": "Tổ chức"
    }
  }
}
```

### 4. Kiểm tra trạng thái đăng nhập
**GET** `/api/auth/check-status`

**Headers (optional):**
```
Authorization: Bearer <token>
```
hoặc cookie `jwt`

**Response Success (200) - Authenticated:**
```json
{
  "success": true,
  "isAuthenticated": true,
  "data": {
    "user": {
      "_id": "user_id",
      "email": "user@example.com",
      "role": "attendee",
      "fullName": "Tên người dùng",
      "organization": "Tổ chức"
    }
  }
}
```

**Response Success (200) - Not authenticated:**
```json
{
  "success": true,
  "isAuthenticated": false,
  "message": "Chưa đăng nhập"
}
```

## Middleware

### protectRoute
Bảo vệ route yêu cầu đăng nhập:
```typescript
import { protectRoute } from "../middlewares/protectRoute";

router.get("/protected", protectRoute, handler);
```

### requireAdmin
Yêu cầu quyền admin:
```typescript
import { requireAdmin } from "../middlewares/protectRoute";

router.get("/admin-only", protectRoute, requireAdmin, handler);
```

### requireOrganizer
Yêu cầu quyền organizer hoặc admin:
```typescript
import { requireOrganizer } from "../middlewares/protectRoute";

router.get("/organizer-only", protectRoute, requireOrganizer, handler);
```

## Cơ chế Single Device Login

1. **Khi đăng nhập:**
   - Kiểm tra xem user có đang đăng nhập ở thiết bị khác không
   - Nếu có, từ chối đăng nhập với mã lỗi 409
   - Nếu không, tạo session mới và lưu sessionId vào database

2. **Khi xác thực token:**
   - Kiểm tra sessionId trong token có khớp với sessionId trong database không
   - Nếu không khớp, token không hợp lệ

3. **Khi đăng xuất:**
   - Xóa sessionId khỏi database
   - Xóa cookie

## Cài đặt và chạy

1. **Cài đặt dependencies:**
```bash
npm install
```

2. **Cấu hình environment variables:**
```env
MONGO_URI=mongodb://localhost:27017/event-management
JWT_SECRET=your-secret-key
NODE_ENV=development
CLIENT_URL=http://localhost:5173
PORT=3000
```

3. **Chạy server:**
```bash
npm run dev
```

## Cấu trúc Database

### User Model
```typescript
{
  fullName: String,
  phone: String,
  email: String (unique),
  password: String (hashed),
  role: String (enum: ["admin", "organizer", "attendee"]),
  organization: String,
  preferences: [String],
  gender: String,
  birthday: Date,
  isOrganizerApproved: Boolean,
  organizerVerifiedAt: Date,
  // Session management
  currentSessionId: String,
  lastLoginAt: Date,
  isActive: Boolean
}
```

## Bảo mật

1. **Password hashing:** Sử dụng bcrypt với salt rounds = 12
2. **JWT tokens:** Có thời hạn 7 ngày
3. **Session management:** Mỗi user chỉ có 1 session active
4. **Input validation:** Sử dụng class-validator
5. **Error handling:** Không tiết lộ thông tin nhạy cảm trong error messages

