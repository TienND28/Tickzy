# 🧪 API TESTING GUIDE - Hướng dẫn Test Kết nối Backend APIs

## 📋 BÁO CÁO TỔNG QUAN: API ĐÃ KẾT NỐI VÀ CHƯA KẾT NỐI

### ✅ **CÁC API ĐÃ KẾT NỐI THÀNH CÔNG**

#### 🔐 **1. AUTHENTICATION APIs** (`/api/auth/*`)
| Endpoint | Method | Frontend Service | Backend Route | Status |
|----------|--------|-----------------|--------------|--------|
| `/api/auth/login` | POST | `authService.loginWithCredentials()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/auth/register` | POST | `authService.registerWithCredentials()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/auth/logout` | POST | `authService.logout()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/auth/google/start` | GET | `authService.initiateGoogleLogin()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/auth/google/callback` | GET | (Backend tự xử lý) | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/auth/sessions` | GET | `authService.getSessions()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |

#### 👥 **2. ADMIN APIs** (`/api/admin/*`)
| Endpoint | Method | Frontend Service | Backend Route | Status |
|----------|--------|-----------------|--------------|--------|
| `/api/admin/users` | GET | `adminService.getAllUsers()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/admin/users/:id` | GET | `adminService.getUserById()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/admin/users` | POST | `adminService.createUser()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/admin/users/:id` | PUT | `adminService.updateUser()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/admin/users/:id` | DELETE | `adminService.deactivateUser()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/admin/events` | GET | `adminService.getAllEvents()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/admin/events/:id/approve` | POST | `adminService.approveEvent()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/admin/events/:id/reject` | POST | `adminService.rejectEvent()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/admin/organizations` | GET | `adminService.getAllOrganizations()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/admin/organizations/:id` | GET | `adminService.getOrganizationById()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/admin/organizations` | POST | `adminService.createOrganization()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/admin/organizations/:id` | PUT | `adminService.updateOrganization()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/admin/organizations/:id` | DELETE | `adminService.deleteOrganization()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/admin/event-types` | GET | `adminService.getAllEventTypes()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/admin/event-types/:id` | GET | `adminService.getEventTypeById()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/admin/event-types` | POST | `adminService.createEventType()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/admin/event-types/:id` | PUT | `adminService.updateEventType()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/admin/event-types/:id` | DELETE | `adminService.deactivateEventType()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |

#### 🏢 **3. ORGANIZER APIs** (`/api/organizer/*`)
| Endpoint | Method | Frontend Service | Backend Route | Status |
|----------|--------|-----------------|--------------|--------|
| `/api/organizer/organizations/mine` | GET | `organizerService.getMyOrganizations()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/organizer/organizations/:id` | GET | `organizerService.getOrganizationById()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/organizer/organizations` | POST | `organizerService.createOrganization()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/organizer/organizations/:id` | PUT | `organizerService.updateOrganization()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/organizer/organizations/:id` | DELETE | `organizerService.deleteOrganization()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/organizer/organizations/:id/upload-logo` | POST | `organizerService.uploadOrganizationLogo()` | ❌ **KHÔNG CÓ** | ❌ **CHƯA KẾT NỐI** |

#### 👤 **4. USER APIs** (`/api/user/*`)
| Endpoint | Method | Frontend Service | Backend Route | Status |
|----------|--------|-----------------|--------------|--------|
| `/api/user/profile` | GET | `userService.getUserProfile()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/user/profile` | PUT | `userService.updateUserProfile()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/user/profile/avatar` | POST | `userService.uploadProfileImage()` | ❌ **KHÔNG CÓ** | ❌ **CHƯA KẾT NỐI** |

#### 🎪 **5. EVENT APIs** (`/api/events/*`)
| Endpoint | Method | Frontend Service | Backend Route | Status |
|----------|--------|-----------------|--------------|--------|
| `/api/events` | GET | `eventService.getPublicEvents()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/events/:id` | GET | (Chưa có service riêng) | ✅ Có | ⚠️ **CÓ THỂ DÙNG** |
| `/api/events/search` | GET | (Chưa có service) | ✅ Có | ⚠️ **CHƯA CÓ FRONTEND SERVICE** |
| `/api/events` | POST | `eventService.createEvent()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/events/:id` | PUT | (Chưa có service riêng) | ✅ Có | ⚠️ **CÓ THỂ DÙNG** |
| `/api/events/:id` | DELETE | (Chưa có service riêng) | ✅ Có | ⚠️ **CÓ THỂ DÙNG** |
| `/api/organizer/events` | GET | `eventService.getOrganizerEvents()` | ❌ **KHÔNG CÓ** | ❌ **CHƯA KẾT NỐI** |
| `/api/organizer/events` | POST | `eventService.createOrganizerEvent()` | ❌ **KHÔNG CÓ** | ❌ **CHƯA KẾT NỐI** |
| `/api/organizer/events/:id` | PUT | `eventService.updateOrganizerEvent()` | ❌ **KHÔNG CÓ** | ❌ **CHƯA KẾT NỐI** |
| `/api/organizer/events/:id` | DELETE | `eventService.deleteOrganizerEvent()` | ❌ **KHÔNG CÓ** | ❌ **CHƯA KẾT NỐI** |
| `/api/organizer/events/:id` | GET | `eventService.getOrganizerEventById()` | ❌ **KHÔNG CÓ** | ❌ **CHƯA KẾT NỐI** |

**⚠️ LƯU Ý QUAN TRỌNG:** Frontend có các hàm gọi `/api/organizer/events/*` nhưng backend **KHÔNG CÓ** route này. Backend chỉ có `/api/events/*` với `protectRoute`. Cần sửa frontend để dùng `/api/events/*` hoặc tạo route mới trong backend.

#### 📂 **6. EVENT TYPES APIs** (`/api/event-types/*`)
| Endpoint | Method | Frontend Service | Backend Route | Status |
|----------|--------|-----------------|--------------|--------|
| `/api/event-types` | GET | `eventTypesService.getEventTypes()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/event-types/:id` | GET | `eventTypesService.getEventTypeById()` | ✅ Có | ✅ **ĐÃ KẾT NỐI** |
| `/api/event-types/search` | GET | (Chưa có service) | ✅ Có | ⚠️ **CHƯA CÓ FRONTEND SERVICE** |
| `/api/event-types` | POST | (Chưa có service) | ✅ Có (protected) | ⚠️ **CHƯA CÓ FRONTEND SERVICE** |
| `/api/event-types/:id` | PUT | (Chưa có service) | ✅ Có (protected) | ⚠️ **CHƯA CÓ FRONTEND SERVICE** |
| `/api/event-types/:id` | DELETE | (Chưa có service) | ✅ Có (protected) | ⚠️ **CHƯA CÓ FRONTEND SERVICE** |

#### 🏛️ **7. VENUE APIs** (`/api/venues/*`)
| Endpoint | Method | Frontend Service | Backend Route | Status |
|----------|--------|-----------------|--------------|--------|
| `/api/venues` | GET | `venueService.getAllVenues()` | ✅ Có (protected) | ✅ **ĐÃ KẾT NỐI** |
| `/api/venues/:id` | GET | `venueService.getVenueById()` | ✅ Có (protected) | ✅ **ĐÃ KẾT NỐI** |
| `/api/venues` | POST | `venueService.createVenue()` | ✅ Có (protected) | ✅ **ĐÃ KẾT NỐI** |
| `/api/venues/:id` | PUT | `venueService.updateVenue()` | ✅ Có (protected) | ✅ **ĐÃ KẾT NỐI** |
| `/api/venues/:id` | DELETE | `venueService.deleteVenue()` | ✅ Có (protected) | ✅ **ĐÃ KẾT NỐI** |
| `/api/venues?search=...` | GET | `venueService.searchVenues()` | ✅ Có (protected) | ✅ **ĐÃ KẾT NỐI** |

---

### ❌ **CÁC API CHƯA KẾT NỐI (CẦN FIX)**

#### 🔴 **1. Organizer Events - ROUTE KHÔNG TỒN TẠI**
**Vấn đề:** Frontend gọi `/api/organizer/events/*` nhưng backend không có route này.

**Frontend đang gọi:**
- `GET /api/organizer/events` → `eventService.getOrganizerEvents()`
- `POST /api/organizer/events` → `eventService.createOrganizerEvent()`
- `PUT /api/organizer/events/:id` → `eventService.updateOrganizerEvent()`
- `DELETE /api/organizer/events/:id` → `eventService.deleteOrganizerEvent()`
- `GET /api/organizer/events/:id` → `eventService.getOrganizerEventById()`

**Backend hiện có:**
- `GET /api/events` (public)
- `GET /api/events/:id` (public)
- `POST /api/events` (protected - cần token)
- `PUT /api/events/:id` (protected)
- `DELETE /api/events/:id` (protected)

**Giải pháp:**
1. **Option 1 (Khuyến nghị):** Sửa frontend để dùng `/api/events/*` thay vì `/api/organizer/events/*`
2. **Option 2:** Tạo route mới `/api/organizer/events/*` trong backend (file: `backend/src/routes/organizer/event.route.ts`)

#### 🔴 **2. User Profile Avatar Upload - ROUTE KHÔNG TỒN TẠI**
**Vấn đề:** Frontend gọi `POST /api/user/profile/avatar` nhưng backend không có route này.

**Frontend:** `userService.uploadProfileImage()` gọi `/api/user/profile/avatar`

**Giải pháp:**
1. Tạo route mới trong backend: `POST /api/user/profile/avatar`
2. Hoặc sửa frontend để dùng `PUT /api/user/profile` với base64 image

#### 🔴 **3. Organization Logo Upload - ROUTE KHÔNG TỒN TẠI**
**Vấn đề:** Frontend có hàm `organizerService.uploadOrganizationLogo()` gọi `/api/organizer/organizations/:id/upload-logo` nhưng backend không có route này.

**Giải pháp:**
1. Backend đã có upload logo trong `POST /api/organizer/organizations` (dùng FormData)
2. Có thể xóa hàm `uploadOrganizationLogo()` trong frontend hoặc tạo route mới trong backend

---

### ✅ **CÁC API ĐÃ ĐƯỢC THÊM VÀO FRONTEND SERVICE (CẬP NHẬT MỚI)**

#### 1. **Admin Event Types Management** ✅ **ĐÃ THÊM**
- Backend có: `GET/POST/PUT/DELETE /api/admin/event-types`
- Frontend: ✅ **ĐÃ CÓ SERVICE** - `adminService.getAllEventTypes()`, `createEventType()`, `updateEventType()`, `deactivateEventType()`

#### 2. **Admin Organizations Management** ✅ **ĐÃ THÊM**
- Backend có: `GET/POST/PUT/DELETE /api/admin/organizations`
- Frontend: ✅ **ĐÃ CÓ SERVICE** - `adminService.getAllOrganizations()`, `createOrganization()`, `updateOrganization()`, `deleteOrganization()`

### ⚠️ **CÁC API CÓ SẴN NHƯNG CHƯA CÓ FRONTEND SERVICE**

#### 1. **Event Search**
- Backend có: `GET /api/events/search`
- Frontend: Chưa có service

#### 4. **Event Types Search**
- Backend có: `GET /api/event-types/search`
- Frontend: Chưa có service

#### 5. **Event Types CRUD (Protected)**
- Backend có: `POST/PUT/DELETE /api/event-types` (cần token)
- Frontend: Chưa có service

---

### 📊 **TỔNG KẾT**

| Loại | Số lượng | Trạng thái |
|------|---------|-----------|
| ✅ **Đã kết nối hoàn toàn** | **~50 APIs** | Services đã tạo, routes đã có |
| ❌ **Chưa kết nối (cần fix)** | **~7 APIs** | Cần sửa route hoặc frontend |
| ⚠️ **Có backend nhưng chưa có frontend** | **~5 APIs** | Có thể thêm service sau |
| ✅ **ĐÃ SỬ DỤNG TRONG COMPONENTS** | **~15 APIs** | UserManagement, EventManagement đã dùng API thực |
| 🔴 **QUAN TRỌNG: Chưa được sử dụng** | **~20+ APIs** | Services có nhưng một số components vẫn dùng MOCK DATA |

**⚠️ LƯU Ý QUAN TRỌNG:** 
- Services đã được tạo và kết nối với backend APIs ✅
- **NHƯNG** hầu hết components/pages vẫn đang sử dụng MOCK DATA thay vì gọi API thực ❌
- Xem chi tiết ở section **"VẤN ĐỀ QUAN TRỌNG: API ĐÃ CÓ SERVICE NHƯNG CHƯA ĐƯỢC SỬ DỤNG"** bên dưới

---

## ⚠️ **VẤN ĐỀ QUAN TRỌNG: API ĐÃ CÓ SERVICE NHƯNG CHƯA ĐƯỢC SỬ DỤNG TRONG COMPONENTS**

### 🔴 **TÌNH TRẠNG HIỆN TẠI**

Mặc dù đã có services kết nối với backend APIs, nhưng **hầu hết các components/pages vẫn đang sử dụng MOCK DATA** thay vì gọi API thực!

### 📋 **CHI TIẾT CÁC API CHƯA ĐƯỢC SỬ DỤNG**

#### 🔴 **1. AUTHENTICATION APIs - CHƯA SỬ DỤNG**

**Vấn đề:**
- `LoginPage.tsx` đang dùng `loginWithMock` từ Redux slice
- `authSlice.ts` có code backend bị **COMMENT OUT**
- Chưa sử dụng `authService.loginWithCredentials()` từ backend

**File cần sửa:**
- `frontend/src/features/auth/login/LoginPage.tsx` - Dòng 75: `dispatch(loginWithMock(data))`
- `frontend/src/features/auth/authSlice.ts` - Dòng 81-143: Code backend bị comment

**Cách sửa:**
```typescript
// Trong LoginPage.tsx, thay đổi từ:
const mockResultAction: any = await dispatch(loginWithMock(data));

// Thành:
import { authService } from '../../../services';
const result = await authService.loginWithCredentials(data.email, data.password);
dispatch(setCredentials({ token: result.token, user: result.user }));
```

**Hoặc uncomment code trong authSlice.ts:**
```typescript
// Uncomment dòng 81-98 trong authSlice.ts để dùng loginUser thay vì loginWithMock
```

---

#### ✅ **2. ADMIN APIs - ĐÃ SỬ DỤNG (CẬP NHẬT MỚI)**

**Trạng thái:**
- ✅ `UserManagement.tsx` đã được sửa để sử dụng `adminService.getAllUsers()`, `createUser()`, `updateUser()`, `deactivateUser()`
- ✅ `EventManagement.tsx` đã được sửa để sử dụng `adminService.getAllEvents()`
- ⚠️ `AdminDashboard.tsx` vẫn đang dùng **MOCK DATA** (cần sửa sau)

**Files đã sửa:**
- ✅ `frontend/src/features/admin/userManagement/UserManagement.tsx` - Đã dùng API thực
- ✅ `frontend/src/features/admin/eventManagement/EventManagement.tsx` - Đã dùng API thực
- ⚠️ `frontend/src/features/admin/dashboard/AdminDashboard.tsx` - Vẫn dùng mock data

**Cách sửa (ví dụ UserManagement.tsx):**
```typescript
// Thay đổi từ:
useEffect(() => {
  const mockUsers: User[] = [ /* ... */ ];
  setUsers(mockUsers);
}, []);

// Thành:
import { adminService } from '../../../services';

useEffect(() => {
  const fetchUsers = async () => {
    try {
      const result = await adminService.getAllUsers();
      setUsers(result.users || result);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };
  fetchUsers();
}, []);
```

---

#### 🔴 **3. EVENT APIs - CHƯA SỬ DỤNG**

**Vấn đề:**
- `HomePage.tsx` đang dùng **HARDCODED DATA** (dòng 31-100+)
- Chưa gọi `eventService.getPublicEvents()`
- Chưa gọi `eventTypesService.getEventTypes()`

**File cần sửa:**
- `frontend/src/pages/home/HomePage.tsx`

**Cách sửa:**
```typescript
// Thêm import:
import { eventService, eventTypesService } from '../../services';

// Thay đổi từ:
const upcomingEvents = [ /* hardcoded data */ ];

// Thành:
const [upcomingEvents, setUpcomingEvents] = useState([]);
const [eventTypes, setEventTypes] = useState([]);

useEffect(() => {
  const fetchData = async () => {
    try {
      const events = await eventService.getPublicEvents();
      const types = await eventTypesService.getEventTypes();
      setUpcomingEvents(events);
      setEventTypes(types);
    } catch (error) {
      console.error('Error fetching events:', error);
    }
  };
  fetchData();
}, []);
```

---

#### 🔴 **4. ORGANIZER APIs - CHƯA KIỂM TRA**

**Cần kiểm tra:**
- Các pages quản lý organizations có gọi `organizerService.getMyOrganizations()` không?
- Các pages tạo event có gọi `eventService.createOrganizerEvent()` không?

---

#### 🔴 **5. USER APIs - CHƯA KIỂM TRA**

**Cần kiểm tra:**
- User profile page có gọi `userService.getUserProfile()` không?
- User settings page có gọi `userService.updateUserProfile()` không?

---

### 📝 **CHECKLIST: CẦN SỬA ĐỂ SỬ DỤNG API THỰC**

#### ✅ **Authentication**
- [ ] Sửa `LoginPage.tsx` để dùng `authService.loginWithCredentials()`
- [ ] Uncomment code backend trong `authSlice.ts` hoặc tạo thunk mới
- [ ] Sửa `RegisterPage.tsx` để dùng `authService.registerWithCredentials()`
- [ ] Kiểm tra `GoogleLoginButton.tsx` đã dùng `authService.initiateGoogleLogin()` chưa (✅ Đã có)

#### ✅ **Admin**
- [ ] Sửa `AdminDashboard.tsx` để gọi API thay vì mock data
- [ ] Sửa `UserManagement.tsx` để dùng `adminService.getAllUsers()`
- [ ] Sửa `EventManagement.tsx` để dùng `adminService.getAllEvents()`
- [ ] Thêm chức năng approve/reject event với `adminService.approveEvent()`

#### ✅ **Events**
- [ ] Sửa `HomePage.tsx` để dùng `eventService.getPublicEvents()`
- [ ] Sửa `HomePage.tsx` để dùng `eventTypesService.getEventTypes()`
- [ ] Kiểm tra event detail page có gọi API không

#### ✅ **Organizer**
- [ ] Kiểm tra organizer dashboard có gọi `organizerService.getMyOrganizations()` không
- [ ] Kiểm tra create event page có gọi `eventService.createOrganizerEvent()` không

#### ✅ **User**
- [ ] Kiểm tra user profile page có gọi `userService.getUserProfile()` không
- [ ] Kiểm tra user settings có gọi `userService.updateUserProfile()` không

#### ✅ **Venues**
- [ ] Kiểm tra venue pages có gọi `venueService.getAllVenues()` không

---

### 🎯 **KẾT LUẬN**

**Tình trạng hiện tại:**
- ✅ Services đã được tạo và kết nối với backend APIs
- ❌ **NHƯNG** hầu hết components/pages vẫn dùng MOCK DATA
- ⚠️ Cần refactor code để thay thế mock data bằng API calls thực

**Ưu tiên sửa:**
1. **Authentication** - Quan trọng nhất, ảnh hưởng toàn bộ app
2. **Admin APIs** - Cần để admin có thể quản lý
3. **Public Events** - Cần để homepage hiển thị events thực

---

## 🚀 Khởi động hệ thống

### Bước 1: Start Backend
```bash
cd backend
npm run dev
```
**Kiểm tra**: Console hiển thị:
```
MONGO CONNECTED: ac-ycepoip-shard-00-00.731q1k8.mongodb.net
Server running on port:8000
Environment: development
Client URL: http://localhost:3000
Google Redirect URI: http://localhost:8000/api/auth/google/callback
```

### Bước 2: Start Frontend  
```bash
cd frontend
PORT=3000 npm start
```
**Kiểm tra**: Browser mở `http://localhost:3000`

---

## 🔐 1. TEST AUTHENTICATION APIs

### A. Login thường
```typescript
// Trong component React
import { authService } from '../services';

const testLogin = async () => {
  try {
    const result = await authService.loginWithCredentials('admin@gmail.com', 'admin123');
    console.log('✅ Login thành công:', result);
    // Kiểm tra localStorage có token không
    console.log('Token:', localStorage.getItem('auth_token'));
    console.log('User:', localStorage.getItem('auth_user'));
  } catch (error) {
    console.error('❌ Login thất bại:', error.message);
  }
};
```

**Cách test trong browser:**
1. Mở Developer Tools (F12) → Console
2. Paste và run:
```javascript
// Test với admin account
fetch('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'admin@gmail.com', password: 'admin123' })
})
.then(res => res.json())
.then(data => console.log('✅ Login success:', data))
.catch(err => console.error('❌ Login failed:', err));
```

### B. Google OAuth Login
1. Click nút "Đăng nhập với Google" 
2. Popup window sẽ mở
3. **Kiểm tra console logs:**
```
🚀 Opening Google OAuth popup: http://localhost:8000/api/auth/google/start
📨 Received message from popup: {type: 'GOOGLE_LOGIN_SUCCESS', payload: {...}}
✅ Google login successful: {token: "...", user: {...}}
```

### C. Test Register
```javascript
fetch('/api/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ 
    name: 'Test User',
    email: 'test@example.com', 
    password: 'password123' 
  })
})
.then(res => res.json())
.then(data => console.log('✅ Register success:', data))
.catch(err => console.error('❌ Register failed:', err));
```

---

## 👥 2. TEST ADMIN APIs

**Lưu ý:** Cần login với admin account trước!

### A. Get All Users
```typescript
import { adminService } from '../services';

const testAdminUsers = async () => {
  try {
    const users = await adminService.getAllUsers();
    console.log('✅ Admin - Get users:', users);
  } catch (error) {
    console.error('❌ Admin API failed:', error.message);
  }
};
```

**Test trong browser console:**
```javascript
// Đảm bảo đã login admin trước
const token = localStorage.getItem('auth_token');

fetch('/api/admin/users', {
  headers: { 'Authorization': `Bearer ${token}` }
})
.then(res => res.json())
.then(data => console.log('✅ Admin users:', data))
.catch(err => console.error('❌ Admin API failed:', err));
```

### B. Create New User
```javascript
const token = localStorage.getItem('auth_token');

fetch('/api/admin/users', {
  method: 'POST',
  headers: { 
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    name: 'New Admin User',
    email: 'newadmin@example.com',
    password: 'password123',
    role: 'organizer'
  })
})
.then(res => res.json())
.then(data => console.log('✅ User created:', data))
.catch(err => console.error('❌ Create user failed:', err));
```

### C. Test Admin Events
```javascript
const token = localStorage.getItem('auth_token');

// Get all events (admin view)
fetch('/api/admin/events', {
  headers: { 'Authorization': `Bearer ${token}` }
})
.then(res => res.json())
.then(data => console.log('✅ Admin events:', data))
.catch(err => console.error('❌ Admin events failed:', err));
```

---

## 🏢 3. TEST ORGANIZER APIs  

**Lưu ý:** Cần login với organizer account!

### A. Organizations Management
```typescript
import { organizerService } from '../services';

const testOrganizerAPIs = async () => {
  try {
    // Get organizations
    const orgs = await organizerService.getMyOrganizations();
    console.log('✅ My organizations:', orgs);
    
    // Create new organization
    const newOrg = await organizerService.createOrganization({
      name: 'Test Organization',
      description: 'A test org',
      website: 'https://test.com'
    });
    console.log('✅ Organization created:', newOrg);
  } catch (error) {
    console.error('❌ Organizer API failed:', error.message);
  }
};
```

### B. Events Management
```typescript
import { eventService } from '../services';

const testOrganizerEvents = async () => {
  try {
    // Get organizer events
    const events = await eventService.getOrganizerEvents();
    console.log('✅ Organizer events:', events);
    
    // Create new event
    const newEvent = await eventService.createOrganizerEvent({
      title: 'Test Event',
      description: 'A test event',
      date: '2024-12-01',
      venue: 'Test Venue'
    });
    console.log('✅ Event created:', newEvent);
  } catch (error) {
    console.error('❌ Event API failed:', error.message);
  }
};
```

---

## 👤 4. TEST USER APIs

### A. Profile Management
```typescript
import { userService } from '../services';

const testUserProfile = async () => {
  try {
    // Get profile
    const profile = await userService.getUserProfile();
    console.log('✅ User profile:', profile);
    
    // Update profile  
    const updated = await userService.updateUserProfile({
      name: 'Updated Name',
      phone: '0123456789'
    });
    console.log('✅ Profile updated:', updated);
  } catch (error) {
    console.error('❌ Profile API failed:', error.message);
  }
};
```

---

## 🎉 5. TEST PUBLIC APIs

### A. Events
```javascript
// Không cần token - public API
fetch('/api/events')
.then(res => res.json())
.then(data => console.log('✅ Public events:', data))
.catch(err => console.error('❌ Public events failed:', err));
```

### B. Event Types
```javascript
fetch('/api/event-types')
.then(res => res.json())
.then(data => console.log('✅ Event types:', data))
.catch(err => console.error('❌ Event types failed:', err));
```

### C. Venues
```javascript
fetch('/api/venues')
.then(res => res.json())
.then(data => console.log('✅ Venues:', data))
.catch(err => console.error('❌ Venues failed:', err));
```

---

## 🔍 6. KIỂM TRA KẾT NỐI API

### A. Tạo Component Test APIs
Tạo file `frontend/src/components/APITestPanel.tsx`:

```tsx
import React, { useState } from 'react';
import { authService, adminService, organizerService, userService, eventService, venueService, eventTypesService } from '../services';

const APITestPanel: React.FC = () => {
  const [results, setResults] = useState<any>({});

  const testAPI = async (name: string, apiCall: () => Promise<any>) => {
    try {
      const result = await apiCall();
      setResults(prev => ({ ...prev, [name]: { success: true, data: result } }));
      console.log(`✅ ${name} success:`, result);
    } catch (error: any) {
      setResults(prev => ({ ...prev, [name]: { success: false, error: error.message } }));
      console.error(`❌ ${name} failed:`, error.message);
    }
  };

  return (
    <div style={{ padding: '20px', border: '1px solid #ccc', margin: '20px' }}>
      <h2>🧪 API Test Panel</h2>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
        
        {/* Auth Tests */}
        <button onClick={() => testAPI('Login', () => 
          authService.loginWithCredentials('admin@gmail.com', 'admin123'))}>
          Test Login
        </button>
        
        <button onClick={() => testAPI('Sessions', () => 
          authService.getSessions())}>
          Test Sessions
        </button>
        
        {/* Admin Tests */}
        <button onClick={() => testAPI('Admin Users', () => 
          adminService.getAllUsers())}>
          Test Admin Users
        </button>
        
        <button onClick={() => testAPI('Admin Events', () => 
          adminService.getAllEvents())}>
          Test Admin Events
        </button>
        
        {/* Organizer Tests */}
        <button onClick={() => testAPI('My Organizations', () => 
          organizerService.getMyOrganizations())}>
          Test Organizations
        </button>
        
        <button onClick={() => testAPI('Organizer Events', () => 
          eventService.getOrganizerEvents())}>
          Test Organizer Events
        </button>
        
        {/* User Tests */}
        <button onClick={() => testAPI('User Profile', () => 
          userService.getUserProfile())}>
          Test User Profile
        </button>
        
        {/* Public Tests */}
        <button onClick={() => testAPI('Public Events', () => 
          eventService.getPublicEvents())}>
          Test Public Events
        </button>
        
        <button onClick={() => testAPI('Event Types', () => 
          eventTypesService.getEventTypes())}>
          Test Event Types
        </button>
        
        <button onClick={() => testAPI('Venues', () => 
          venueService.getAllVenues())}>
          Test Venues
        </button>
      </div>

      {/* Results Display */}
      <div style={{ marginTop: '20px' }}>
        <h3>Test Results:</h3>
        {Object.entries(results).map(([name, result]: [string, any]) => (
          <div key={name} style={{ 
            padding: '10px', 
            margin: '5px', 
            backgroundColor: result.success ? '#e8f5e8' : '#ffe8e8',
            border: `1px solid ${result.success ? '#4caf50' : '#f44336'}`
          }}>
            <strong>{name}:</strong> 
            {result.success ? 
              <span style={{ color: 'green' }}> ✅ Success</span> : 
              <span style={{ color: 'red' }}> ❌ Failed: {result.error}</span>
            }
          </div>
        ))}
      </div>
    </div>
  );
};

export default APITestPanel;
```

### B. Thêm vào App.tsx để test:
```tsx
// Trong App.tsx thêm dòng này để test:
import APITestPanel from './components/APITestPanel';

// Trong render return thêm:
{process.env.NODE_ENV === 'development' && <APITestPanel />}
```

---

## 📊 7. MONITORING & DEBUGGING

### A. Backend Logs
Kiểm tra terminal backend để thấy:
```
POST /api/auth/login 200 - 145ms
GET /api/admin/users 200 - 67ms  
POST /api/organizer/organizations 201 - 234ms
```

### B. Network Tab
1. Mở DevTools → Network tab
2. Test các API calls
3. Kiểm tra:
   - **Status codes**: 200, 201 (success), 401 (unauthorized), 500 (error)
   - **Request headers**: Authorization token có được gửi không
   - **Response**: Dữ liệu trả về đúng format chưa

### C. Console Logs
Các services đã có built-in console logs:
```
✅ Login thành công: {token: "...", user: {...}}
❌ Admin API failed: Unauthorized access
🚀 Opening Google OAuth popup: http://localhost:8000/api/auth/google/start
```

---

## ⚡ 8. QUICK TEST CHECKLIST

### ✅ Auth APIs (Đã kết nối)
- [x] POST `/api/auth/login` → Token + User data
- [x] POST `/api/auth/register` → Success message  
- [x] GET `/api/auth/google/start` → Redirect to Google
- [x] POST `/api/auth/logout` → Success
- [x] GET `/api/auth/sessions` → Sessions list

### ✅ Admin APIs (Đã kết nối - Requires admin token)
- [x] GET `/api/admin/users` → Users array
- [x] GET `/api/admin/users/:id` → User details
- [x] POST `/api/admin/users` → New user created
- [x] PUT `/api/admin/users/:id` → User updated
- [x] DELETE `/api/admin/users/:id` → User deactivated
- [x] GET `/api/admin/events` → Events array
- [x] POST `/api/admin/events/:id/approve` → Event approved
- [x] POST `/api/admin/events/:id/reject` → Event rejected
- [ ] GET `/api/admin/organizations` → Organizations (chưa có frontend service)
- [ ] GET/POST/PUT/DELETE `/api/admin/event-types` → Event types (chưa có frontend service)

### ✅ Organizer APIs (Đã kết nối - Requires organizer token)
- [x] GET `/api/organizer/organizations/mine` → My organizations
- [x] GET `/api/organizer/organizations/:id` → Organization details
- [x] POST `/api/organizer/organizations` → New org created
- [x] PUT `/api/organizer/organizations/:id` → Organization updated
- [x] DELETE `/api/organizer/organizations/:id` → Organization deleted
- [ ] GET `/api/organizer/events` → **❌ ROUTE KHÔNG TỒN TẠI** (dùng `/api/events` thay thế)
- [ ] POST `/api/organizer/events` → **❌ ROUTE KHÔNG TỒN TẠI** (dùng `/api/events` thay thế)

### ✅ User APIs (Đã kết nối - Requires user token)
- [x] GET `/api/user/profile` → User profile
- [x] PUT `/api/user/profile` → Profile updated
- [ ] POST `/api/user/profile/avatar` → **❌ ROUTE KHÔNG TỒN TẠI**

### ✅ Event APIs (Một phần đã kết nối)
- [x] GET `/api/events` → Public events (no token)
- [x] GET `/api/events/:id` → Event details (no token)
- [x] POST `/api/events` → Create event (requires token)
- [ ] PUT `/api/events/:id` → Update event (có route nhưng chưa có service riêng)
- [ ] DELETE `/api/events/:id` → Delete event (có route nhưng chưa có service riêng)
- [ ] GET `/api/events/search` → Search events (chưa có frontend service)

### ✅ Event Types APIs (Đã kết nối - Public GET)
- [x] GET `/api/event-types` → Event types list (no token)
- [x] GET `/api/event-types/:id` → Event type details (no token)
- [ ] GET `/api/event-types/search` → Search (chưa có frontend service)
- [ ] POST `/api/event-types` → Create (có route protected, chưa có frontend service)
- [ ] PUT `/api/event-types/:id` → Update (có route protected, chưa có frontend service)
- [ ] DELETE `/api/event-types/:id` → Delete (có route protected, chưa có frontend service)

### ✅ Venue APIs (Đã kết nối - Requires token)
- [x] GET `/api/venues` → Venues list
- [x] GET `/api/venues/:id` → Venue details
- [x] POST `/api/venues` → Create venue
- [x] PUT `/api/venues/:id` → Update venue
- [x] DELETE `/api/venues/:id` → Delete venue
- [x] GET `/api/venues?search=...` → Search venues

---

## 🔧 HƯỚNG DẪN SỬA CÁC VẤN ĐỀ QUAN TRỌNG

### 🔴 **VẤN ĐỀ 1: Organizer Events Route Không Tồn Tại**

**Mô tả:** Frontend đang gọi `/api/organizer/events/*` nhưng backend không có route này.

**Cách sửa (Option 1 - Khuyến nghị):** Sửa frontend service để dùng `/api/events/*`

Sửa file `frontend/src/services/eventService.ts`:

```typescript
// Thay đổi từ:
export const getOrganizerEvents = async (): Promise<Event[]> => {
  const response = await axiosClient.get('/organizer/events');
  // ...
};

// Thành:
export const getOrganizerEvents = async (): Promise<Event[]> => {
  const response = await axiosClient.get('/events'); // Backend sẽ filter theo user hiện tại
  // ...
};
```

Tương tự cho các hàm khác: `createOrganizerEvent`, `updateOrganizerEvent`, `deleteOrganizerEvent`, `getOrganizerEventById`.

**Cách sửa (Option 2):** Tạo route mới trong backend

Tạo file `backend/src/routes/organizer/event.route.ts`:

```typescript
import { Router } from "express";
import { EventController } from "../../controllers/event/event.controller";
import { protectRoute } from "../../middlewares/protectRoute";
import { requireOrgRole } from "../../middlewares/roleCheck";

const router = Router();
router.use(protectRoute);
router.use(requireOrgRole(["organizer"])); // Chỉ organizer mới được truy cập

router.get("/", EventController.getOrganizerEvents); // Cần tạo method này trong controller
router.post("/", EventController.create);
router.get("/:id", EventController.getById);
router.put("/:id", EventController.update);
router.delete("/:id", EventController.remove);

export default router;
```

Sau đó thêm vào `backend/src/server.ts`:
```typescript
import organizerEventRoutes from "./routes/organizer/event.route";
// ...
app.use("/api/organizer/events", organizerEventRoutes);
```

---

### 🔴 **VẤN ĐỀ 2: User Profile Avatar Upload Route Không Tồn Tại**

**Cách sửa (Option 1 - Khuyến nghị):** Sửa frontend để dùng `PUT /api/user/profile` với base64

File `frontend/src/services/userService.ts` đã có fallback logic, nhưng có thể cải thiện:

```typescript
export const uploadProfileImage = async (imageFile: File): Promise<string> => {
  try {
    // Convert to base64 và dùng updateUserProfile
    const base64 = await fileToBase64(imageFile);
    const updatedUser = await updateUserProfile({ profileImage: base64 });
    return updatedUser.profileImage || '';
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Không thể upload ảnh profile');
  }
};
```

**Cách sửa (Option 2):** Tạo route mới trong backend

Thêm vào `backend/src/routes/user/user.profile.route.ts`:

```typescript
import { cloudinaryUpload } from "../../middlewares/cloudinaryUpload";

router.post(
  "/profile/avatar",
  cloudinaryUpload([{ name: "avatar", maxCount: 1 }], "users"),
  UserProfileController.uploadAvatar // Cần tạo method này
);
```

---

### 🔴 **VẤN ĐỀ 3: Organization Logo Upload Route Không Tồn Tại**

**Giải pháp:** Backend đã hỗ trợ upload logo trong `POST /api/organizer/organizations` với FormData. 

Có thể xóa hàm `uploadOrganizationLogo()` trong `frontend/src/services/organizerService.ts` vì không cần thiết, hoặc giữ lại nhưng sửa để dùng `updateOrganization()` với FormData.

---

## 🚨 TROUBLESHOOTING

### 1. "Cannot connect to backend"
- ✅ Backend running on port 8000?
- ✅ MongoDB connected?
- ✅ CORS configured cho localhost:3000?

### 2. "Unauthorized" errors
- ✅ Đã login trước chưa?
- ✅ Token có trong localStorage không?
- ✅ Token có expired không?

### 3. Google OAuth không hoạt động
- ✅ Backend có Google credentials thật?
- ✅ Frontend chạy đúng port 3000?
- ✅ Popup có bị block không?

### 4. "API not found" errors
- ✅ Backend routes có tồn tại không?
- ✅ Frontend API endpoints đúng chưa?
- ✅ HTTP method đúng không (GET/POST/PUT/DELETE)?

---

## 🎯 KẾT LUẬN

Sau khi test xong tất cả APIs theo hướng dẫn trên, bạn sẽ biết chính xác:
- ✅ APIs nào đã hoạt động
- ❌ APIs nào còn lỗi cần fix
- 🔒 Authentication flow có ổn không
- 📊 Data format có đúng không

**Happy Testing! 🚀**