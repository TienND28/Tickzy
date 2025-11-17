# 🚀 Frontend Services - Kết nối với Backend APIs

## 📋 Tổng quan

Tất cả các services đã được cập nhật để kết nối trực tiếp với backend APIs có sẵn. **KHÔNG** được sửa đổi code backend.

## 🔗 Services đã hoàn thành

### ✅ AuthService (`authService.ts`)
- **Login**: `loginWithCredentials(email, password)`
- **Register**: `registerWithCredentials(name, email, password)`
- **Google OAuth**: `initiateGoogleLogin()` - Sử dụng popup window
- **Logout**: `logout()`
- **Sessions**: `getSessions()`

### ✅ AdminService (`adminService.ts`)
- **User Management**: `getAllUsers()`, `getUserById()`, `createUser()`, `updateUser()`
- **Event Management**: `getAllEvents()`, `approveEvent()`, `rejectEvent()`

### ✅ OrganizerService (`organizerService.ts`)
- **Organization CRUD**: `getMyOrganizations()`, `createOrganization()`, `updateOrganization()`, `deleteOrganization()`
- **Logo Upload**: `uploadOrganizationLogo(file)`

### ✅ UserService (`userService.ts`)
- **Profile**: `getUserProfile()`, `updateUserProfile()`
- **Utilities**: `getCachedUser()`, `isAuthenticated()`, `getAuthToken()`

### ✅ EventService (`eventService.ts`)
- **Public Events**: `getPublicEvents()`, `createEvent()`
- **Organizer Events**: `getOrganizerEvents()`, `createOrganizerEvent()`, `updateOrganizerEvent()`, `deleteOrganizerEvent()`
- **Admin Events**: `getAdminEvents()`, `approveEvent()`, `rejectEvent()`

### ✅ VenueService (`venueService.ts`)
- **Venue CRUD**: `getAllVenues()`, `getVenueById()`, `createVenue()`, `updateVenue()`, `deleteVenue()`
- **Search**: `searchVenues(params)`

### ✅ EventTypesService (`eventTypesService.ts`)
- **Event Types**: `getEventTypes()`, `getEventTypeById()`

## 🔧 Cách sử dụng

### Import services
```typescript
// Import individual services
import { authService, adminService, eventService } from '../services';

// Hoặc import tất cả
import services from '../services';
```

### Ví dụ Login
```typescript
import { authService } from '../services';

const handleLogin = async (email: string, password: string) => {
  try {
    const result = await authService.loginWithCredentials(email, password);
    console.log('✅ Login thành công:', result);
    // Token và user được tự động lưu vào localStorage
  } catch (error) {
    console.error('❌ Login thất bại:', error.message);
  }
};
```

### Ví dụ Google OAuth
```typescript
import { authService } from '../services';

const handleGoogleLogin = async () => {
  try {
    const result = await authService.initiateGoogleLogin();
    console.log('✅ Google login thành công:', result);
    // Popup window sẽ tự đóng sau khi thành công
  } catch (error) {
    console.error('❌ Google login thất bại:', error.message);
  }
};
```

### Ví dụ Admin Operations
```typescript
import { adminService } from '../services';

const getAllUsers = async () => {
  try {
    const users = await adminService.getAllUsers();
    console.log('👥 Danh sách users:', users);
  } catch (error) {
    console.error('❌ Lỗi lấy users:', error.message);
  }
};
```

### Ví dụ Event Management
```typescript
import { eventService } from '../services';

// Public events
const getEvents = async () => {
  const events = await eventService.getPublicEvents();
  console.log('🎉 Events:', events);
};

// Organizer tạo event mới
const createNewEvent = async (eventData) => {
  const newEvent = await eventService.createOrganizerEvent(eventData);
  console.log('✅ Event đã tạo:', newEvent);
};
```

## 🌐 Backend Routes Mapping

```
✅ AUTH (/api/auth)
├── POST /login → authService.loginWithCredentials()
├── POST /register → authService.registerWithCredentials()
├── GET /google → authService.initiateGoogleLogin()
├── POST /logout → authService.logout()
└── GET /sessions → authService.getSessions()

✅ ADMIN (/api/admin)
├── GET /users → adminService.getAllUsers()
├── POST /users → adminService.createUser()
├── PUT /users/:id → adminService.updateUser()
├── GET /events → adminService.getAllEvents()
└── PUT /events/:id → adminService.approveEvent/rejectEvent()

✅ ORGANIZER (/api/organizer)
├── GET /organizations → organizerService.getMyOrganizations()
├── POST /organizations → organizerService.createOrganization()
├── PUT /organizations/:id → organizerService.updateOrganization()
├── DELETE /organizations/:id → organizerService.deleteOrganization()
└── GET/POST/PUT/DELETE /events → eventService.organizer methods

✅ USER (/api/user)
├── GET /profile → userService.getUserProfile()
└── PUT /profile → userService.updateUserProfile()

✅ PUBLIC ROUTES
├── GET /api/events → eventService.getPublicEvents()
├── GET /api/event-types → eventTypesService.getEventTypes()
└── GET /api/venues → venueService.getAllVenues()
```

## 🔐 Authentication

- Token được tự động lưu vào `localStorage` với key `auth_token`
- User info được lưu vào `localStorage` với key `auth_user`
- Tất cả API calls tự động gửi token trong header `Authorization: Bearer <token>`

## ⚡ Backend Status

Backend đang chạy với:
- **MongoDB**: Đã kết nối với URI thật
- **Google OAuth**: Đã có credentials thật
- **Port**: 8000
- **All APIs**: Đã sẵn sàng và hoạt động

## 🚨 Lưu ý quan trọng

1. **KHÔNG** được sửa đổi code trong folder `backend/`
2. Tất cả services đã handle error và response parsing
3. localStorage được tự động quản lý cho auth token
4. Google OAuth sử dụng popup window với postMessage communication
5. Tất cả types đã được định nghĩa trong mỗi service file

## 🧪 Testing

Để test các services:

1. **Start backend**: `cd backend && npm start`
2. **Start frontend**: `cd frontend && npm start`
3. **Test authentication**: Thử login với admin@gmail.com / admin123
4. **Test Google OAuth**: Click nút Google Login
5. **Test APIs**: Sử dụng các service methods trong components

Tất cả services đã sẵn sàng để sử dụng! 🎉