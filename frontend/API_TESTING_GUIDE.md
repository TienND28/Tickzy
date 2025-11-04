# 🧪 API TESTING GUIDE - Hướng dẫn Test Kết nối Backend APIs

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

### ✅ Auth APIs
- [ ] POST `/api/auth/login` → Token + User data
- [ ] POST `/api/auth/register` → Success message  
- [ ] GET `/api/auth/google/start` → Redirect to Google
- [ ] POST `/api/auth/logout` → Success
- [ ] GET `/api/auth/sessions` → Sessions list

### ✅ Admin APIs (Requires admin token)
- [ ] GET `/api/admin/users` → Users array
- [ ] POST `/api/admin/users` → New user created
- [ ] PUT `/api/admin/users/:id` → User updated
- [ ] GET `/api/admin/events` → Events array
- [ ] PUT `/api/admin/events/:id` → Event approved/rejected

### ✅ Organizer APIs (Requires organizer token)
- [ ] GET `/api/organizer/organizations` → Organizations array
- [ ] POST `/api/organizer/organizations` → New org created
- [ ] GET `/api/organizer/events` → Organizer events
- [ ] POST `/api/organizer/events` → New event created

### ✅ User APIs (Requires user token)
- [ ] GET `/api/user/profile` → User profile
- [ ] PUT `/api/user/profile` → Profile updated

### ✅ Public APIs (No token required)
- [ ] GET `/api/events` → Public events
- [ ] GET `/api/event-types` → Event types
- [ ] GET `/api/venues` → Venues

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