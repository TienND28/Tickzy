# Admin Dashboard

## Tổng quan

Admin Dashboard là giao diện quản trị toàn diện cho hệ thống quản lý sự kiện, được thiết kế với giao diện hiện đại và đầy đủ tính năng.

## Tính năng chính

### 🎨 Giao diện

- **Màu nền chủ đạo**: Trắng với hỗ trợ chế độ tối
- **Responsive**: Tương thích với mọi thiết bị
- **Dark/Light Mode**: Chuyển đổi giao diện sáng/tối
- **Multi-language**: Hỗ trợ 3 ngôn ngữ (Tiếng Việt, English, 日本語)

### 🧭 Navigation

- **Sidebar**: Thanh điều hướng bên trái với khả năng thu gọn
- **Header**: Thanh điều khiển trên cùng với các tiện ích
- **Breadcrumb**: Hiển thị vị trí hiện tại

### 📊 Dashboard

- **Biểu đồ Highcharts**:
  - Doanh thu của tất cả sự kiện theo thời gian
  - Số lượng vé bán được cho từng sự kiện
  - Lọc theo thời gian (7 ngày, 30 ngày, 1 năm)
- **Thống kê tổng quan**: Cards hiển thị các chỉ số quan trọng
- **Thao tác nhanh**: Liên kết đến các trang quản lý

### 👥 Quản lý User

- **CRUD Operations**: Tạo, xem, sửa, xóa người dùng
- **Tìm kiếm & Lọc**: Theo tên, email, vai trò, trạng thái
- **Quản lý trạng thái**: Ban/Unban tài khoản
- **Upload avatar**: Thay đổi ảnh đại diện
- **Bulk actions**: Thao tác hàng loạt

### 🎪 Quản lý Sự kiện

- **CRUD Operations**: Tạo, xem, sửa, xóa sự kiện
- **Upload ảnh**: Thêm ảnh cho sự kiện
- **Quản lý giá vé**: Thiết lập giá và số lượng vé
- **Theo dõi bán vé**: Hiển thị tiến độ bán vé
- **Phân loại**: Conference, Workshop, Meetup, etc.

### 🔔 Quản lý Thông báo

- **Tạo thông báo**: Với hỗ trợ đính kèm ảnh
- **Gửi hàng loạt**: Thông báo đến tất cả người dùng
- **Lên lịch**: Gửi thông báo theo thời gian
- **Phân loại**: Info, Warning, Success, Error
- **Trạng thái**: Draft, Sent, Scheduled

### ⚙️ Cài đặt cá nhân

- **Thông tin cá nhân**: Cập nhật thông tin admin
- **Upload avatar**: Thay đổi ảnh đại diện
- **Bảo mật**: Đổi mật khẩu, 2FA, quản lý phiên
- **Tùy chọn**: Ngôn ngữ, múi giờ, chế độ hiển thị

## Cấu trúc thư mục

```
src/
├── components/admin/
│   ├── AdminLayout.tsx          # Layout chính cho admin
│   ├── AdminLayout.scss
│   ├── AdminSidebar.tsx         # Sidebar navigation
│   ├── AdminSidebar.scss
│   ├── AdminHeader.tsx          # Header với controls
│   └── AdminHeader.scss
├── pages/admin/
│   ├── AdminRouter.tsx          # Router cho admin
│   ├── AdminDashboard.tsx       # Trang dashboard chính
│   ├── AdminDashboard.scss
│   ├── UserManagement.tsx       # Quản lý người dùng
│   ├── UserManagement.scss
│   ├── EventManagement.tsx      # Quản lý sự kiện
│   ├── EventManagement.scss
│   ├── NotificationManagement.tsx # Quản lý thông báo
│   ├── NotificationManagement.scss
│   ├── AdminSettings.tsx        # Cài đặt cá nhân
│   └── AdminSettings.scss
└── i18n/
    └── i18n.ts                  # Cấu hình đa ngôn ngữ
```

## Công nghệ sử dụng

### Frontend

- **React 19** với TypeScript
- **SCSS** cho styling
- **Highcharts** cho biểu đồ
- **React Router** cho navigation
- **Redux Toolkit** cho state management
- **i18next** cho đa ngôn ngữ

### Dependencies

```json
{
  "highcharts": "^latest",
  "highcharts-react-official": "^latest",
  "react-i18next": "^latest",
  "i18next": "^latest",
  "i18next-browser-languagedetector": "^latest"
}
```

## Cách sử dụng

### 1. Truy cập Admin Dashboard

- Đăng nhập với tài khoản có role = 'admin'
- Tự động redirect đến `/admin/dashboard`

### 2. Navigation

- **Sidebar**: Click vào các menu để chuyển trang
- **Thu gọn**: Click nút "Thu gọn thanh bên"
- **Header**: Sử dụng các controls (theme, language, user menu)

### 3. Dashboard

- **Biểu đồ**: Tương tác với biểu đồ Highcharts
- **Lọc thời gian**: Chọn khoảng thời gian hiển thị
- **Thao tác nhanh**: Click vào các action cards

### 4. Quản lý dữ liệu

- **Tìm kiếm**: Sử dụng search box
- **Lọc**: Chọn filters phù hợp
- **Bulk actions**: Chọn nhiều items và thực hiện hành động
- **CRUD**: Sử dụng các buttons để tạo, sửa, xóa

## Tính năng nâng cao

### 🌓 Dark Mode

- Tự động lưu preference vào localStorage
- Smooth transition khi chuyển đổi
- Tất cả components đều hỗ trợ dark theme

### 🌐 Multi-language

- Hỗ trợ 3 ngôn ngữ: Tiếng Việt, English, 日本語
- Tự động detect ngôn ngữ từ browser
- Lưu preference vào localStorage

### 📱 Responsive Design

- Mobile-first approach
- Sidebar collapse trên mobile
- Grid layout tự động điều chỉnh

### 🎨 UI/UX

- Modern design với gradient và shadows
- Consistent color scheme
- Smooth animations và transitions
- Accessible design patterns

## Bảo mật

### 🔐 Authentication

- Chỉ admin users mới có thể truy cập
- Auto redirect nếu không có quyền
- Session management

### 🛡️ Data Protection

- Input validation
- XSS protection
- CSRF protection (khi integrate với backend)

## Performance

### ⚡ Optimization

- Lazy loading cho routes
- Memoization cho expensive components
- Optimized images và assets
- Efficient state management

### 📊 Monitoring

- Error boundaries
- Loading states
- Performance metrics (có thể thêm)

## Tương lai

### 🚀 Planned Features

- Real-time notifications
- Advanced analytics
- Export/Import data
- API integration
- Role-based permissions
- Audit logs

### 🔧 Improvements

- Unit tests
- E2E tests
- Performance monitoring
- Accessibility improvements
- Mobile app version

## Support

Nếu có vấn đề hoặc cần hỗ trợ, vui lòng liên hệ team development.
