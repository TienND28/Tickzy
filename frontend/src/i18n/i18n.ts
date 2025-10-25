import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

const resources = {
  vi: {
    translation: {
      // Common
      'common.back': 'Quay lại',
      'common.save': 'Lưu',
      'common.cancel': 'Hủy',
      'common.delete': 'Xóa',
      'common.edit': 'Chỉnh sửa',
      'common.add': 'Thêm',
      'common.search': 'Tìm kiếm',
      'common.filter': 'Lọc',
      'common.reset': 'Đặt lại',
      'common.loading': 'Đang tải...',
      'common.logout': 'Đăng xuất',
      'common.themeToggle': 'Chuyển đổi chế độ',
      'common.languageToggle': 'Chuyển đổi ngôn ngữ',
      
      // Navigation
      'nav.adminPanel': 'Admin Panel',
      'nav.dashboard': 'Bảng điều khiển',
      'nav.notifications': 'Quản lý thông báo',
      'nav.users': 'Quản lý User',
      'nav.events': 'Quản lý Sự kiện',
      'nav.settings': 'Cài đặt cá nhân',
      
      // Sidebar
      'sidebar.dashboard': 'Bảng điều khiển',
      'sidebar.dashboard.tooltip': 'Tổng quan hệ thống và thống kê',
      'sidebar.notifications': 'Quản lý thông báo',
      'sidebar.notifications.tooltip': 'Gửi và quản lý thông báo đến người dùng',
      'sidebar.users': 'Quản lý User',
      'sidebar.users.tooltip': 'Quản lý tài khoản người dùng',
      'sidebar.events': 'Quản lý Sự kiện',
      'sidebar.events.tooltip': 'Tạo và quản lý sự kiện, vé',
      'sidebar.settings': 'Cài đặt cá nhân',
      'sidebar.settings.tooltip': 'Thông tin cá nhân và cài đặt',
      'sidebar.sections.dashboard': 'BẢNG ĐIỀU KHIỂN',
      'sidebar.sections.personal': 'TRUNG TÂM CÁ NHÂN',
      'sidebar.collapse': 'Thu gọn thanh bên',
      'sidebar.expand': 'Mở rộng thanh bên',
      
      // Dashboard
      'dashboard.title': 'Bảng điều khiển Admin',
      'dashboard.revenue': 'Doanh thu của tất cả sự kiện',
      'dashboard.tickets': 'Số lượng vé bán được cho từng sự kiện',
      'dashboard.totalRevenue': 'Tổng doanh thu',
      'dashboard.totalEvents': 'Số sự kiện',
      'dashboard.ticketsSold': 'Vé đã bán',
      'dashboard.activeUsers': 'Người dùng hoạt động',
      
      // User Management
      'users.title': 'Quản lý User',
      'users.addUser': 'Thêm User',
      'users.searchPlaceholder': 'Tìm kiếm theo tên hoặc email...',
      'users.statusFilter': 'Tất cả trạng thái',
      'users.roleFilter': 'Tất cả vai trò',
      'users.status.active': 'Hoạt động',
      'users.status.banned': 'Bị cấm',
      'users.role.admin': 'Admin',
      'users.role.organizer': 'Organizer',
      'users.role.user': 'User',
      
      // Event Management
      'events.title': 'Quản lý Sự kiện',
      'events.createEvent': 'Tạo sự kiện',
      'events.searchPlaceholder': 'Tìm kiếm sự kiện...',
      'events.categoryFilter': 'Tất cả loại',
      'events.statusFilter': 'Tất cả trạng thái',
      'events.category.conference': 'Hội nghị',
      'events.category.workshop': 'Workshop',
      'events.category.meetup': 'Meetup',
      'events.status.active': 'Hoạt động',
      'events.status.inactive': 'Tạm dừng',
      'events.status.cancelled': 'Đã hủy',
      
      // Notifications
      'notifications.title': 'Quản lý thông báo',
      'notifications.createNotification': 'Tạo thông báo',
      'notifications.searchPlaceholder': 'Tìm kiếm thông báo...',
      'notifications.typeFilter': 'Tất cả loại',
      'notifications.statusFilter': 'Tất cả trạng thái',
      'notifications.type.info': 'Thông tin',
      'notifications.type.warning': 'Cảnh báo',
      'notifications.type.success': 'Thành công',
      'notifications.type.error': 'Lỗi',
      'notifications.status.draft': 'Nháp',
      'notifications.status.sent': 'Đã gửi',
      'notifications.status.scheduled': 'Đã lên lịch',
      
      // Settings
      'settings.title': 'Cài đặt cá nhân',
      'settings.profile': 'Thông tin cá nhân',
      'settings.security': 'Bảo mật',
      'settings.notifications': 'Thông báo',
      'settings.preferences': 'Tùy chọn',
      'settings.changePassword': 'Đổi mật khẩu',
      'settings.twoFactor': 'Xác thực hai yếu tố',
      'settings.sessions': 'Phiên đăng nhập',
      
      // Theme
      'theme.light': 'Sáng',
      'theme.dark': 'Tối',
      'theme.auto': 'Tự động',
      
      // Language
      'language.vietnamese': 'Tiếng Việt',
      'language.english': 'English',
      'language.japanese': '日本語',
      
      // Time and filters
      'common.time': 'Thời gian',
      'common.revenue': 'Doanh thu (VNĐ)',
      'common.tickets': 'Số lượng vé',
      'common.timeFilter': 'Lọc theo thời gian:',
      'common.last7Days': '7 ngày qua',
      'common.last30Days': '30 ngày qua',
      'common.lastYear': '1 năm qua'
    }
  },
  en: {
    translation: {
      // Common
      'common.back': 'Back',
      'common.save': 'Save',
      'common.cancel': 'Cancel',
      'common.delete': 'Delete',
      'common.edit': 'Edit',
      'common.add': 'Add',
      'common.search': 'Search',
      'common.filter': 'Filter',
      'common.reset': 'Reset',
      'common.loading': 'Loading...',
      'common.logout': 'Logout',
      'common.themeToggle': 'Toggle theme',
      'common.languageToggle': 'Change language',
      
      // Navigation
      'nav.adminPanel': 'Admin Panel',
      'nav.dashboard': 'Dashboard',
      'nav.notifications': 'Notification Management',
      'nav.users': 'User Management',
      'nav.events': 'Event Management',
      'nav.settings': 'Personal Settings',
      
      // Sidebar
      'sidebar.dashboard': 'Dashboard',
      'sidebar.dashboard.tooltip': 'System overview and statistics',
      'sidebar.notifications': 'Notification Management',
      'sidebar.notifications.tooltip': 'Send and manage notifications to users',
      'sidebar.users': 'User Management',
      'sidebar.users.tooltip': 'Manage user accounts',
      'sidebar.events': 'Event Management',
      'sidebar.events.tooltip': 'Create and manage events, tickets',
      'sidebar.settings': 'Personal Settings',
      'sidebar.settings.tooltip': 'Personal information and settings',
      'sidebar.sections.dashboard': 'DASHBOARD',
      'sidebar.sections.personal': 'PERSONAL CENTER',
      'sidebar.collapse': 'Collapse sidebar',
      'sidebar.expand': 'Expand sidebar',
      
      // Dashboard
      'dashboard.title': 'Admin Dashboard',
      'dashboard.revenue': 'Revenue from all events',
      'dashboard.tickets': 'Tickets sold for each event',
      'dashboard.totalRevenue': 'Total Revenue',
      'dashboard.totalEvents': 'Total Events',
      'dashboard.ticketsSold': 'Tickets Sold',
      'dashboard.activeUsers': 'Active Users',
      
      // User Management
      'users.title': 'User Management',
      'users.addUser': 'Add User',
      'users.searchPlaceholder': 'Search by name or email...',
      'users.statusFilter': 'All statuses',
      'users.roleFilter': 'All roles',
      'users.status.active': 'Active',
      'users.status.banned': 'Banned',
      'users.role.admin': 'Admin',
      'users.role.organizer': 'Organizer',
      'users.role.user': 'User',
      
      // Event Management
      'events.title': 'Event Management',
      'events.createEvent': 'Create Event',
      'events.searchPlaceholder': 'Search events...',
      'events.categoryFilter': 'All categories',
      'events.statusFilter': 'All statuses',
      'events.category.conference': 'Conference',
      'events.category.workshop': 'Workshop',
      'events.category.meetup': 'Meetup',
      'events.status.active': 'Active',
      'events.status.inactive': 'Inactive',
      'events.status.cancelled': 'Cancelled',
      
      // Notifications
      'notifications.title': 'Notification Management',
      'notifications.createNotification': 'Create Notification',
      'notifications.searchPlaceholder': 'Search notifications...',
      'notifications.typeFilter': 'All types',
      'notifications.statusFilter': 'All statuses',
      'notifications.type.info': 'Information',
      'notifications.type.warning': 'Warning',
      'notifications.type.success': 'Success',
      'notifications.type.error': 'Error',
      'notifications.status.draft': 'Draft',
      'notifications.status.sent': 'Sent',
      'notifications.status.scheduled': 'Scheduled',
      
      // Settings
      'settings.title': 'Personal Settings',
      'settings.profile': 'Personal Information',
      'settings.security': 'Security',
      'settings.notifications': 'Notifications',
      'settings.preferences': 'Preferences',
      'settings.changePassword': 'Change Password',
      'settings.twoFactor': 'Two-Factor Authentication',
      'settings.sessions': 'Login Sessions',
      
      // Theme
      'theme.light': 'Light',
      'theme.dark': 'Dark',
      'theme.auto': 'Auto',
      
      // Language
      'language.vietnamese': 'Tiếng Việt',
      'language.english': 'English',
      'language.japanese': '日本語',
      
      // Time and filters
      'common.time': 'Time',
      'common.revenue': 'Revenue (VND)',
      'common.tickets': 'Number of tickets',
      'common.timeFilter': 'Filter by time:',
      'common.last7Days': 'Last 7 days',
      'common.last30Days': 'Last 30 days',
      'common.lastYear': 'Last year'
    }
  },
  ja: {
    translation: {
      // Common
      'common.back': '戻る',
      'common.save': '保存',
      'common.cancel': 'キャンセル',
      'common.delete': '削除',
      'common.edit': '編集',
      'common.add': '追加',
      'common.search': '検索',
      'common.filter': 'フィルター',
      'common.reset': 'リセット',
      'common.loading': '読み込み中...',
      'common.logout': 'ログアウト',
      'common.themeToggle': 'テーマ切り替え',
      'common.languageToggle': '言語を変更',
      
      // Navigation
      'nav.adminPanel': 'Admin Panel',
      'nav.dashboard': 'ダッシュボード',
      'nav.notifications': '通知管理',
      'nav.users': 'ユーザー管理',
      'nav.events': 'イベント管理',
      'nav.settings': '個人設定',
      
      // Sidebar
      'sidebar.dashboard': 'ダッシュボード',
      'sidebar.dashboard.tooltip': 'システム概要と統計',
      'sidebar.notifications': '通知管理',
      'sidebar.notifications.tooltip': 'ユーザーへの通知送信と管理',
      'sidebar.users': 'ユーザー管理',
      'sidebar.users.tooltip': 'ユーザーアカウントの管理',
      'sidebar.events': 'イベント管理',
      'sidebar.events.tooltip': 'イベントとチケットの作成・管理',
      'sidebar.settings': '個人設定',
      'sidebar.settings.tooltip': '個人情報と設定',
      'sidebar.sections.dashboard': 'ダッシュボード',
      'sidebar.sections.personal': '個人センター',
      'sidebar.collapse': 'サイドバーを折りたたむ',
      'sidebar.expand': 'サイドバーを展開',
      
      // Dashboard
      'dashboard.title': '管理者ダッシュボード',
      'dashboard.revenue': '全イベントの収益',
      'dashboard.tickets': '各イベントのチケット販売数',
      'dashboard.totalRevenue': '総収益',
      'dashboard.totalEvents': '総イベント数',
      'dashboard.ticketsSold': '販売チケット数',
      'dashboard.activeUsers': 'アクティブユーザー',
      
      // User Management
      'users.title': 'ユーザー管理',
      'users.addUser': 'ユーザー追加',
      'users.searchPlaceholder': '名前またはメールで検索...',
      'users.statusFilter': 'すべてのステータス',
      'users.roleFilter': 'すべての役割',
      'users.status.active': 'アクティブ',
      'users.status.banned': '禁止',
      'users.role.admin': '管理者',
      'users.role.organizer': 'オーガナイザー',
      'users.role.user': 'ユーザー',
      
      // Event Management
      'events.title': 'イベント管理',
      'events.createEvent': 'イベント作成',
      'events.searchPlaceholder': 'イベントを検索...',
      'events.categoryFilter': 'すべてのカテゴリ',
      'events.statusFilter': 'すべてのステータス',
      'events.category.conference': '会議',
      'events.category.workshop': 'ワークショップ',
      'events.category.meetup': 'ミートアップ',
      'events.status.active': 'アクティブ',
      'events.status.inactive': '非アクティブ',
      'events.status.cancelled': 'キャンセル',
      
      // Notifications
      'notifications.title': '通知管理',
      'notifications.createNotification': '通知作成',
      'notifications.searchPlaceholder': '通知を検索...',
      'notifications.typeFilter': 'すべてのタイプ',
      'notifications.statusFilter': 'すべてのステータス',
      'notifications.type.info': '情報',
      'notifications.type.warning': '警告',
      'notifications.type.success': '成功',
      'notifications.type.error': 'エラー',
      'notifications.status.draft': '下書き',
      'notifications.status.sent': '送信済み',
      'notifications.status.scheduled': 'スケジュール済み',
      
      // Settings
      'settings.title': '個人設定',
      'settings.profile': '個人情報',
      'settings.security': 'セキュリティ',
      'settings.notifications': '通知',
      'settings.preferences': '設定',
      'settings.changePassword': 'パスワード変更',
      'settings.twoFactor': '二要素認証',
      'settings.sessions': 'ログインセッション',
      
      // Theme
      'theme.light': 'ライト',
      'theme.dark': 'ダーク',
      'theme.auto': '自動',
      
      // Language
      'language.vietnamese': 'Tiếng Việt',
      'language.english': 'English',
      'language.japanese': '日本語',
      
      // Time and filters
      'common.time': '時間',
      'common.revenue': '収益（VND）',
      'common.tickets': 'チケット数',
      'common.timeFilter': '時間でフィルター:',
      'common.last7Days': '過去7日',
      'common.last30Days': '過去30日',
      'common.lastYear': '過去1年'
    }
  }
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'vi',
    debug: false,
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage'],
    },
  });

export default i18n;
