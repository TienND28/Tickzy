import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Trash2, Pencil } from 'lucide-react';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import adminService, { AdminUser } from '../../../services/adminService';
import './UserManagement.scss';

interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: 'admin' | 'organizer' | 'attendee';
  status: 'active' | 'banned';
  joinDate: string;
  lastActive: string;
}

const PAGE_SIZE = 10;
const DEFAULT_TEMP_PASSWORD = 'TempPassword123!';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [form, setForm] = useState({
    name: '', email: '', role: 'attendee' as User['role'], status: 'active' as User['status'], avatar: ''
  });
  
  // Confirmation Modal State
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState({
    title: '',
    message: '',
    onConfirm: () => {},
    onCancel: () => {}
  });

  // Alert Modal State
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const [paginationInfo, setPaginationInfo] = useState({
    total: 0,
    totalPages: 1,
  });
  const pageStart = paginationInfo.total === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const pageEnd = paginationInfo.total === 0 ? 0 : Math.min(paginationInfo.total, currentPage * PAGE_SIZE);
  const totalPages = Math.max(1, paginationInfo.totalPages || 1);

  const goToPreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage((prev) => prev - 1);
    }
  };

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage((prev) => prev + 1);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        showAlert('Vui lòng chọn file ảnh hợp lệ.');
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        showAlert('Ảnh quá lớn. Vui lòng chọn ảnh nhỏ hơn 5MB.');
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (e) => {
        setForm({ ...form, avatar: e.target?.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    
    const file = e.dataTransfer.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        showAlert('Vui lòng chọn file ảnh hợp lệ.');
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        showAlert('Ảnh quá lớn. Vui lòng chọn ảnh nhỏ hơn 5MB.');
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (e) => {
        setForm({ ...form, avatar: e.target?.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const removeAvatar = () => {
    setForm({ ...form, avatar: '' });
  };

  // Confirmation Modal Helper
  const showConfirmation = (title: string, message: string, onConfirm: () => void) => {
    setConfirmConfig({
      title,
      message,
      onConfirm: () => {
        onConfirm();
        setShowConfirmModal(false);
      },
      onCancel: () => setShowConfirmModal(false)
    });
    setShowConfirmModal(true);
  };

  // Alert Modal Helper
  const showAlert = (message: string) => {
    setAlertMessage(message);
    setShowAlertModal(true);
  };
  
  // Helper function để map AdminUser từ adminService sang User interface
  const mapAdminUserToUser = (user: AdminUser): User => {
    const joinDate = user.createdAt 
      ? new Date(user.createdAt).toISOString().split('T')[0] 
      : new Date().toISOString().split('T')[0];
    const lastActive = user.lastLogin 
      ? new Date(user.lastLogin).toISOString().split('T')[0] 
      : joinDate;
    
    return {
      id: user.id,
      name: user.name || 'Unknown',
      email: user.email || '',
      avatar: user.avatar || '',
      role: user.role === 'admin' ? 'admin' : user.role === 'organizer' ? 'organizer' : 'attendee', // Frontend và backend đều dùng 'attendee'
      status: user.isActive ? 'active' : 'banned',
      joinDate,
      lastActive,
    };
  };
  
  // Removed notifyForm state as it's no longer needed

  // Load users from API (LUÔN dùng API thực)
  const loadUsers = useCallback(async (pageToFetch: number = 1) => {
      // Kiểm tra token trước khi gọi API
      const token = localStorage.getItem('auth_token');
      if (!token) {
        console.error('❌ No auth token found. User needs to login first.');
        setUsers([]);
        return;
      }
      
      try {
        console.log('🔄 [UserManagement] Loading users from REAL API...');
        console.log('🔑 [UserManagement] Token exists:', !!token);
        console.log('📋 [UserManagement] Filters:', { searchTerm, statusFilter, roleFilter });
        
        // LUÔN dùng API thực từ backend
        // Frontend và backend đều dùng 'attendee', không cần map
        let backendRoleFilter = roleFilter;
        if (backendRoleFilter === 'user') {
          backendRoleFilter = 'attendee';
        }
        
        const response = await adminService.getAllUsers({
          page: pageToFetch,
          limit: PAGE_SIZE,
          search: searchTerm || undefined,
          role: backendRoleFilter !== 'all' ? backendRoleFilter : undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          includeInactive: true, // Include cả inactive users để thấy tất cả (bao gồm cả Google users chưa verify)
        });
        
        console.log('📦 [UserManagement] getAllUsers API Response:', response);
        console.log('👥 [UserManagement] Users count from API:', response.users?.length || 0);
        
        if (!response || !response.users) {
          console.warn('⚠️ [UserManagement] Invalid response - no users property:', response);
          setUsers([]);
          return;
        }
        
        if (!Array.isArray(response.users)) {
          console.warn('⚠️ [UserManagement] Users is not an array:', typeof response.users, response.users);
          console.warn('⚠️ [UserManagement] Full response:', JSON.stringify(response, null, 2));
          setUsers([]);
          return;
        }
        
        // Map AdminUser từ adminService sang User interface cho component
        // adminService đã normalize _id -> id rồi, chỉ cần map role và status
        const mappedUsers: User[] = response.users.map((user: AdminUser) => {
          const mappedUser = mapAdminUserToUser(user);
          
          console.log('👤 Mapped user:', { 
            id: mappedUser.id, 
            email: mappedUser.email, 
            name: mappedUser.name,
            role: mappedUser.role,
            status: mappedUser.status,
            isActive: user.isActive,
            isVerified: user.isVerified
          });
          return mappedUser;
        });
        
        console.log('✅ Successfully mapped users, total:', mappedUsers.length);
        console.log('📋 Users list:', mappedUsers.map(u => ({ email: u.email, name: u.name, role: u.role })));
        setUsers(mappedUsers);
        const apiPagination = response.pagination || {
          page: pageToFetch,
          limit: PAGE_SIZE,
          total: mappedUsers.length,
          totalPages: Math.max(1, Math.ceil(mappedUsers.length / PAGE_SIZE)),
        };
        const computedTotal = apiPagination.total ?? mappedUsers.length;
        const limitForCalc = apiPagination.limit ?? PAGE_SIZE;
        const normalizedTotalPages =
          apiPagination.totalPages ??
          Math.max(
            1,
            Math.ceil(
              (apiPagination.total ?? mappedUsers.length) /
                (limitForCalc || 1)
            )
          );
        setPaginationInfo({
          total: computedTotal,
          totalPages: normalizedTotalPages,
        });
        if (pageToFetch > normalizedTotalPages) {
          setCurrentPage(normalizedTotalPages);
        }
      } catch (error: any) {
        console.error('❌ Error loading users from API:', error);
        console.error('❌ Error details:', {
          message: error.message,
          response: error.response?.data,
          status: error.response?.status,
          url: error.config?.url,
          baseURL: error.config?.baseURL
        });
        
        setUsers([]);
        
        // Xử lý các loại lỗi khác nhau
        let errorMessage = 'Không thể tải danh sách users từ server.';
        
        if (error.response) {
          const status = error.response.status;
          const backendMessage = error.response.data?.message || '';
          
          if (status === 401) {
            // Unauthorized - Token không hợp lệ hoặc session expired
            if (backendMessage.includes('session') || backendMessage.includes('expired') || backendMessage.includes('token')) {
              errorMessage = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
              // Tự động logout và redirect sau 2 giây
              setTimeout(() => {
                localStorage.removeItem('auth_token');
                localStorage.removeItem('auth_user');
                window.location.href = '/';
              }, 2000);
            } else {
              errorMessage = 'Bạn không có quyền truy cập. Vui lòng đăng nhập lại.';
            }
          } else if (status === 403) {
            // Forbidden - Không có quyền admin
            errorMessage = 'Bạn không có quyền truy cập trang này. Chỉ admin mới có thể xem danh sách users.';
          } else if (status === 404) {
            errorMessage = 'API endpoint không tồn tại. Vui lòng kiểm tra cấu hình backend.';
          } else if (status >= 500) {
            errorMessage = 'Lỗi server. Vui lòng thử lại sau.';
          } else if (backendMessage) {
            errorMessage = backendMessage;
          }
        } else if (error.request) {
          // Network error - không có response từ server
          errorMessage = 'Không thể kết nối đến server. Vui lòng kiểm tra:\n' +
            '1. Backend có đang chạy không? (http://localhost:8000)\n' +
            '2. Kiểm tra kết nối mạng';
        } else {
          errorMessage = error.message || errorMessage;
        }
        
        showAlert(errorMessage);
      }
  }, [roleFilter, searchTerm, statusFilter]);
    
  useEffect(() => {
    loadUsers(currentPage);
  }, [loadUsers, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, roleFilter]);

  useEffect(() => {
    setSelectedUsers([]);
  }, [users]);

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || user.status === statusFilter;
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    
    return matchesSearch && matchesStatus && matchesRole;
  })
  // Sắp xếp users theo thời gian login mới nhất lên đầu (newest logins first)
  .sort((a, b) => {
    // Nếu không có lastActive (tương ứng với lastLogin), đưa xuống cuối
    if (!a.lastActive && !b.lastActive) return 0;
    if (!a.lastActive) return 1;
    if (!b.lastActive) return -1;
    
    // So sánh thời gian login (mới nhất lên đầu)
    const dateA = new Date(a.lastActive);
    const dateB = new Date(b.lastActive);
    return dateB.getTime() - dateA.getTime();
  });

  const handleSelectUser = (userId: string) => {
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    if (selectedUsers.length === filteredUsers.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(filteredUsers.map(user => user.id));
    }
  };

  const handleBanUser = async (userId: string) => {
    try {
      const user = users.find(u => u.id === userId);
      if (!user) {
        console.error('❌ [UserManagement] User not found:', userId);
        showAlert('Không tìm thấy user');
        return;
      }
      
      // Toggle ban status: if banned -> unban (set isActive: true), if active -> ban (set isActive: false)
      const newIsActive = user.status === 'banned'; // If banned, set to active (unban), else set to inactive (ban)
      
      console.log('🔄 [UserManagement] Ban/Unban user:', {
        userId,
        currentStatus: user.status,
        newIsActive,
        action: newIsActive ? 'unban' : 'ban'
      });
      
      await adminService.updateUser(userId, {
        isActive: newIsActive,
      });
      
      console.log('✅ [UserManagement] User status updated successfully');
      
      await loadUsers(currentPage);
      
      // Show success message
      const actionText = newIsActive ? 'đã được mở khóa' : 'đã bị chặn';
      console.log(`✅ User ${actionText} successfully`);
    } catch (error: any) {
      console.error('❌ [UserManagement] Error updating user:', error);
      console.error('❌ [UserManagement] Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      
      // Hiển thị error message từ API hoặc fallback
      const errorMessage = error.message || 'Không thể cập nhật người dùng';
      showAlert(errorMessage);
    }
  };

  const handleDeleteUsers = async () => {
    showConfirmation(
      'Xóa vĩnh viễn tài khoản?',
      `Hành động này sẽ XÓA VĨNH VIỄN ${selectedUsers.length} tài khoản đã chọn. Dữ liệu sẽ bị loại bỏ khỏi hệ thống và không thể khôi phục. Bạn có chắc chắn muốn tiếp tục?`,
      async () => {
        try {
          console.log('⚠️ [UserManagement] Permanently deleting users:', selectedUsers);
          await Promise.all(selectedUsers.map(id => adminService.deleteUserPermanently(id)));
          
          console.log('✅ [UserManagement] All selected users permanently removed');
          
          const deletedCount = selectedUsers.length;
          await loadUsers(currentPage);
          setSelectedUsers([]);
          
          // Show success message
          console.log(`✅ ${deletedCount} users deleted successfully`);
        } catch (error: any) {
          console.error('❌ [UserManagement] Error deleting users:', error);
          console.error('❌ [UserManagement] Error details:', {
            message: error.message,
            response: error.response?.data,
            status: error.response?.status
          });
          
          // Hiển thị error message từ API hoặc fallback
          const errorMessage = error.message || 'Không thể xóa người dùng';
          showAlert(errorMessage);
        }
      }
    );
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return { text: 'Quản trị viên', color: '#ef4444', icon: '👑' };
      case 'organizer':
        return { text: 'Người tổ chức', color: '#f59e0b', icon: '🎪' };
      case 'attendee':
        return { text: 'Người tham dự', color: '#10b981', icon: '👤' };
      case 'user': // Backward compatibility - convert old 'user' to 'attendee'
        return { text: 'Người tham dự', color: '#10b981', icon: '👤' };
      default:
        return { text: 'Người tham dự', color: '#10b981', icon: '👤' };
    }
  };

  const openCreate = () => {
    setEditingUser(null);
    setForm({ name: '', email: '', role: 'attendee', status: 'active', avatar: '' });
    setShowAddModal(true);
  };

  const openEdit = (u: User) => {
    setEditingUser(u);
    setForm({ name: u.name, email: u.email, role: u.role, status: u.status, avatar: u.avatar || '' });
    setShowAddModal(true);
  };

  const saveUser = async () => {
    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim().toLowerCase();

    if (!trimmedName || !trimmedEmail) { 
      showAlert('Vui lòng nhập tên và email'); 
      return; 
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      showAlert('Email không hợp lệ');
      return;
    }

    const emailExists = users.some((user) => 
      user.email.toLowerCase() === trimmedEmail &&
      (!editingUser || user.id !== editingUser.id)
    );

    if (emailExists) {
      showAlert('Email đã tồn tại trong hệ thống');
      return;
    }

    const normalizedPayload = {
      name: trimmedName,
      email: trimmedEmail,
      role: form.role,
      isActive: form.status === 'active',
      avatar: form.avatar || undefined,
    };
    
    try {
      if (editingUser) {
        // Update existing user
        await adminService.updateUser(editingUser.id, normalizedPayload);
      } else {
        // Create new user - Note: Backend requires password, but we'll use a default
        // In real app, you should ask for password or generate one
        await adminService.createUser({
          ...normalizedPayload,
          password: DEFAULT_TEMP_PASSWORD, // TODO: Should ask user for password or generate one
          isVerified: true,
        });
      }
      
      await loadUsers(currentPage);
      setShowAddModal(false);
    } catch (error: any) {
      console.error('❌ [UserManagement] Error saving user:', error);
      console.error('❌ [UserManagement] Error message:', error.message);
      
      // Hiển thị error message từ API hoặc fallback
      const errorMessage = error.message || 'Không thể lưu người dùng';
      showAlert(errorMessage);
    }
  };

  const deleteOne = async (id: string) => {
    const user = users.find(u => u.id === id);
    const userName = user?.name || user?.email || 'user này';
    
    showConfirmation(
      'Xóa vĩnh viễn tài khoản?',
      `Hành động này sẽ XÓA VĨNH VIỄN tài khoản ${userName}. Dữ liệu sẽ bị loại bỏ khỏi hệ thống và không thể khôi phục. Bạn có chắc chắn muốn tiếp tục?`,
      async () => {
        try {
          console.log('⚠️ [UserManagement] Permanently deleting user:', id, userName);
          
          await adminService.deleteUserPermanently(id);
          
          console.log('✅ [UserManagement] User permanently deleted');
          
          await loadUsers(currentPage);
          
          // Show success message
          console.log(`✅ User ${userName} deleted successfully`);
        } catch (error: any) {
          console.error('❌ [UserManagement] Error deleting user:', error);
          console.error('❌ [UserManagement] Error details:', {
            message: error.message,
            response: error.response?.data,
            status: error.response?.status
          });
          
          // Hiển thị error message từ API hoặc fallback
          const errorMessage = error.message || 'Không thể xóa người dùng';
          showAlert(errorMessage);
        }
      }
    );
  };

  const openDetail = (u: User) => {
    setDetailUser(u);
  };

  // Removed sendPrivateNotification function as it's no longer needed

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return { text: 'Hoạt động', color: '#10b981', icon: '✅' };
      case 'banned':
        return { text: 'Đã chặn', color: '#ef4444', icon: '🚫' };
      default:
        return { text: 'Hoạt động', color: '#10b981', icon: '✅' };
    }
  };

  return (
    <div className="user-management">
      <AdminPageHeader 
        title="Quản lý người dùng"
        showBackButton={false}
        rightContent={
          <button 
            className="btn btn-primary"
            onClick={openCreate}
          >
            <Plus className="btn-icon" size={18} />
            <span>Thêm người dùng</span>
          </button>
        }
      />

      <div className="filters-section">
        <div className="search-box">
          <Search className="search-icon" size={14} />
          <input
            type="text"
            placeholder="Tìm kiếm người dùng..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        
        <div className="filter-group">
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Hoạt động</option>
            <option value="banned">Đã chặn</option>
          </select>
          
          <select 
            value={roleFilter} 
            onChange={(e) => setRoleFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">Tất cả vai trò</option>
            <option value="admin">Quản trị viên</option>
            <option value="organizer">Người tổ chức</option>
            <option value="attendee">Người tham dự</option>
          </select>
        </div>
      </div>

      <div className="actions-bar">
        <div className="selection-info">
          <span>
            {selectedUsers.length > 0
              ? `Đã chọn ${selectedUsers.length} người dùng`
              : 'Chọn để thực hiện hành động'
            }
          </span>
        </div>
        <div className="bulk-actions">
          <button 
            className="btn btn-danger delete-pill"
            onClick={handleDeleteUsers}
            disabled={selectedUsers.length === 0}
            title="Xóa các tài khoản đã chọn - dữ liệu sẽ bị xóa vĩnh viễn"
          >
            <Trash2 className="btn-icon" size={11} />
            <span className="btn-text">Xóa đã chọn</span>
          </button>
        </div>
      </div>

      <div className="users-table">
        <div className="table-header">
          <div className="table-cell checkbox">
            <input
              type="checkbox"
              checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
              onChange={handleSelectAll}
            />
          </div>
          <div className="table-cell">Người dùng</div>
          <div className="table-cell">Vai trò</div>
          <div className="table-cell">Trạng thái</div>
          <div className="table-cell">Ngày tham gia</div>
          <div className="table-cell">Hoạt động cuối</div>
          <div className="table-cell">Thao tác</div>
        </div>

        <div className="table-body">
          {filteredUsers.map(user => (
            <div 
              key={user.id} 
              className="table-row"
              onClick={() => openDetail(user)}
              style={{ cursor: 'pointer' }}
            >
              <div 
                className="table-cell checkbox"
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="checkbox"
                  checked={selectedUsers.includes(user.id)}
                  onChange={(e) => {
                    e.stopPropagation();
                    handleSelectUser(user.id);
                  }}
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
              
              <div className="table-cell user-info">
                <div className="user-avatar">
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.name} />
                  ) : (
                    <span className="avatar-initial">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="user-details">
                  <div className="user-name">{user.name}</div>
                  <div className="user-email">{user.email}</div>
                </div>
              </div>

              <div className="table-cell">
                <span 
                  className="role-badge"
                  style={{ backgroundColor: getRoleBadge(user.role).color }}
                >
                  {getRoleBadge(user.role).text}
                </span>
              </div>

              <div className="table-cell">
                {(() => {
                  const statusInfo = getStatusBadge(user.status);
                  const statusClass = user.status === 'active' ? 'status-active' : 'status-banned';
                  return (
                    <span className={`status-badge ${statusClass}`}>
                      {statusInfo.text}
                    </span>
                  );
                })()}
              </div>

              <div className="table-cell">
                {new Date(user.joinDate).toLocaleDateString('vi-VN')}
              </div>

              <div className="table-cell">
                {user.lastActive ? (
                  <div className="last-active-info">
                    <div className="date-time">
                      {new Date(user.lastActive).toLocaleDateString('vi-VN')}
                    </div>
                    <div className="time-only">
                      {new Date(user.lastActive).toLocaleTimeString('vi-VN', { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </div>
                  </div>
                ) : (
                  <span className="no-login">Chưa đăng nhập</span>
                )}
              </div>

              <div className="table-cell actions">
                <button 
                  className="btn btn-sm btn-primary" 
                  title="Chỉnh sửa" 
                  onClick={(e) => {
                    e.stopPropagation();
                    openEdit(user);
                  }}
                >
                  <Pencil className="btn-icon" size={14} />
                </button>
                <button 
                  className={`btn btn-sm ${user.status === 'banned' ? 'btn-success' : 'btn-warning'}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleBanUser(user.id);
                  }}
                  title={user.status === 'banned' ? 'Bỏ chặn' : 'Chặn'}
                >
                  {user.status === 'banned' ? '✅' : '🚫'}
                </button>
                <button 
                  className="btn btn-sm btn-danger" 
                  title="Xóa vĩnh viễn" 
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteOne(user.id);
                  }}
                >
                  <Trash2 className="btn-icon" size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {paginationInfo.total > 0 && (
        <div className="pagination-controls">
          <button
            className="pagination-btn"
            onClick={goToPreviousPage}
            disabled={currentPage === 1}
          >
            ← Trước
          </button>
          <div className="pagination-info">
            <span>Trang {currentPage} / {totalPages}</span>
            <span className="divider">•</span>
            <span>
              Hiển thị {pageStart}-{pageEnd} / {paginationInfo.total} người dùng
            </span>
          </div>
          <button
            className="pagination-btn"
            onClick={goToNextPage}
            disabled={currentPage === totalPages}
          >
            Tiếp →
          </button>
        </div>
      )}

      {filteredUsers.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">👥</div>
          <h3>Không tìm thấy người dùng</h3>
          <p>Thử thay đổi bộ lọc để tìm kiếm</p>
        </div>
      )}

      {showAddModal && (
        <div className="modal-overlay user-modal-overlay">
          <div className="modal user-modal">
            <div className="modal-header user-modal-header">
              <div className="modal-title-section">
                <div className="modal-icon">
                  <span className="icon-user-plus">👤</span>
                </div>
                <div className="modal-title-content">
                  <h3>{editingUser ? 'Cập nhật người dùng' : 'Thêm người dùng mới'}</h3>
                  <p className="modal-subtitle">
                    {editingUser ? 'Cập nhật thông tin người dùng' : 'Thêm người dùng mới vào hệ thống'}
                  </p>
                </div>
              </div>
              <button className="close-btn" onClick={() => setShowAddModal(false)}>
                <span className="close-icon" style={{ color: '#dc2626' }}>✖</span>
              </button>
            </div>
            <div className="modal-body user-modal-body">
              <div className="form-section">
                <div className="form-group">
                  <label className="form-label">
                    Họ và tên
                  </label>
                  <div className="input-wrapper">
                    <input 
                      className="form-input" 
                      value={form.name} 
                      onChange={e => setForm({ ...form, name: e.target.value })}
                      placeholder="Nhập họ và tên"
                    />
                    <div className="input-focus-line"></div>
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    Email
                  </label>
                  <div className="input-wrapper">
                    <input 
                      className="form-input" 
                      type="email"
                      value={form.email} 
                      onChange={e => setForm({ ...form, email: e.target.value })}
                      placeholder="Nhập email"
                    />
                    <div className="input-focus-line"></div>
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    Vai trò
                  </label>
                  <div className="select-wrapper">
                    <select 
                      className="form-select" 
                      value={form.role} 
                      onChange={e => setForm({ ...form, role: e.target.value as any })}
                    >
                      <option value="admin">Quản trị viên</option>
                      <option value="organizer">Người tổ chức</option>
                      <option value="attendee">Người tham dự</option>
                    </select>
                    <div className="select-arrow">▼</div>
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    Trạng thái
                  </label>
                  <div className="select-wrapper">
                    <select 
                      className="form-select" 
                      value={form.status} 
                      onChange={e => setForm({ ...form, status: e.target.value as any })}
                    >
                      <option value="active">Hoạt động</option>
                      <option value="banned">Đã chặn</option>
                    </select>
                    <div className="select-arrow">▼</div>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Ảnh đại diện
                  </label>
                  <div 
                    className="file-upload-wrapper"
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                  >
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleAvatarUpload} 
                      className="file-input"
                      id="avatar-upload-input"
                    />
                    <div className="file-upload-display">
                      {form.avatar ? (
                        <div className="image-preview-wrapper">
                          <div className="avatar-preview-container">
                            <div className="avatar-preview-circle">
                              <img src={form.avatar} alt="Avatar Preview" />
                              <button 
                                type="button"
                                className="remove-image-btn"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  removeAvatar();
                                }}
                                title="Xóa ảnh"
                              >
                                ✖
                              </button>
                            </div>
                          </div>
                          <div className="avatar-actions">
                            <button
                              type="button"
                              className="change-image-btn"
                              onClick={() => document.getElementById('avatar-upload-input')?.click()}
                            >
                              Thay đổi ảnh
                            </button>
                            <button
                              type="button"
                              className="remove-image-btn-text"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                removeAvatar();
                              }}
                            >
                              Xóa ảnh
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="file-upload-placeholder">
                          <div className="upload-icon">📁</div>
                          <span className="file-text">Nhấp hoặc kéo thả ảnh vào đây</span>
                          <span className="file-hint">JPG, PNG hoặc GIF (tối đa 5MB)</span>
                          <button
                            type="button"
                            className="browse-btn"
                            onClick={() => document.getElementById('avatar-upload-input')?.click()}
                          >
                            Chọn ảnh
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer user-modal-footer">
              <div className="footer-actions">
                <button className="btn btn-save" onClick={saveUser}>
                  {editingUser ? 'Lưu' : 'Tạo'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {detailUser && (
        <div className="modal-overlay user-detail-overlay">
          <div className="modal user-detail-modal">
            <div className="modal-header user-detail-header">
              <div className="header-content">
                <h3>Chi tiết người dùng</h3>
                <p>{detailUser.name}</p>
              </div>
              <button className="close" onClick={() => setDetailUser(null)}>✖</button>
            </div>
            
            <div className="modal-body user-detail-body">
              <div className="user-detail-content">
                <div className="detail-section">
                  <div className="detail-image">
                    {detailUser.avatar ? (
                      <img src={detailUser.avatar} alt={detailUser.name} />
                    ) : (
                      <div className="image-placeholder">
                        <span className="placeholder-icon avatar-initial">
                          {detailUser.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  <div className="detail-info">
                    <div className="info-row">
                      <span className="info-label">
                        Họ và tên:
                      </span>
                      <span className="info-value">{detailUser.name}</span>
                    </div>
                    
                    <div className="info-row">
                      <span className="info-label">
                        Email:
                      </span>
                      <span className="info-value">{detailUser.email}</span>
                    </div>
                    
                    <div className="info-row">
                      <span className="info-label">
                        Vai trò:
                      </span>
                      <span 
                        className="role-badge"
                        style={{ backgroundColor: getRoleBadge(detailUser.role).color }}
                      >
                        {getRoleBadge(detailUser.role).text}
                      </span>
                    </div>
                    
                    <div className="info-row">
                      <span className="info-label">
                        Trạng thái:
                      </span>
                      <span 
                        className={`status-badge ${detailUser.status === 'active' ? 'status-active' : 'status-banned'}`}
                      >
                        {getStatusBadge(detailUser.status).text}
                      </span>
                    </div>
                    
                    <div className="info-row">
                      <span className="info-label">
                        Ngày tham gia:
                      </span>
                      <span className="info-value">
                        {new Date(detailUser.joinDate).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                    
                    <div className="info-row">
                      <span className="info-label">
                        Hoạt động cuối:
                      </span>
                      <span className="info-value">
                        {detailUser.lastActive ? (
                          <>
                            {new Date(detailUser.lastActive).toLocaleDateString('vi-VN')} {' '}
                            {new Date(detailUser.lastActive).toLocaleTimeString('vi-VN', { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </>
                        ) : (
                          'Chưa đăng nhập'
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="modal-footer user-detail-footer">
              <div className="footer-actions">
                <button className="btn btn-primary" onClick={() => { setDetailUser(null); openEdit(detailUser); }}>
                  Chỉnh sửa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal */}
      {showConfirmModal && (
        <div className="confirmation-modal-overlay" onClick={() => setShowConfirmModal(false)}>
          <div className="confirmation-modal" onClick={(e) => e.stopPropagation()}>
            <div className="confirmation-modal-content">
              <div className="confirmation-icon">
                ⚠️
              </div>
              <h3 className="confirmation-title">
                {confirmConfig.title}
              </h3>
              <p className="confirmation-message">
                {confirmConfig.message}
              </p>
              <div className="confirmation-actions">
                <button 
                  className="confirmation-btn btn-cancel"
                  onClick={confirmConfig.onCancel}
                >
                  Hủy bỏ
                </button>
                <button 
                  className="confirmation-btn btn-confirm"
                  onClick={confirmConfig.onConfirm}
                >
                  Xác nhận
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Alert Modal */}
      {showAlertModal && (
        <div className="alert-modal-overlay" onClick={() => setShowAlertModal(false)}>
          <div className="alert-modal" onClick={(e) => e.stopPropagation()}>
            <div className="alert-modal-content">
              <div className="alert-icon">
                ⚠️
              </div>
              <p className="alert-modal-message">{alertMessage}</p>
              <div className="alert-modal-actions">
                <button 
                  className="alert-btn btn-ok"
                  onClick={() => setShowAlertModal(false)}
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
