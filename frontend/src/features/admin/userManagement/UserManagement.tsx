import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import adminService, { AdminUser } from '../../../services/adminService';
import './UserManagement.scss';

interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: 'admin' | 'organizer' | 'user';
  status: 'active' | 'banned';
  joinDate: string;
  lastActive: string;
}

const UserManagement: React.FC = () => {
  const { t } = useTranslation();
  const [users, setUsers] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [form, setForm] = useState({
    name: '', email: '', role: 'user' as User['role'], status: 'active' as User['status'], avatar: ''
  });

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert(t('user.invalidImageFile'));
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert(t('user.imageTooLarge') || 'Ảnh quá lớn. Vui lòng chọn ảnh nhỏ hơn 5MB.');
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
        alert(t('user.invalidImageFile') || 'Vui lòng chọn file ảnh hợp lệ.');
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert(t('user.imageTooLarge') || 'Ảnh quá lớn. Vui lòng chọn ảnh nhỏ hơn 5MB.');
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
      role: user.role === 'attendee' ? 'user' : (user.role === 'admin' ? 'admin' : user.role === 'organizer' ? 'organizer' : 'user'),
      status: user.isActive ? 'active' : 'banned',
      joinDate,
      lastActive,
    };
  };
  
  // Removed notifyForm state as it's no longer needed

  // Load users from API (LUÔN dùng API thực)
  useEffect(() => {
    const loadUsers = async () => {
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
        // Map role filter: frontend uses 'user' but backend uses 'attendee'
        let backendRoleFilter = roleFilter;
        if (roleFilter === 'user') {
          backendRoleFilter = 'attendee';
        }
        
        const response = await adminService.getAllUsers({
          page: 1,
          limit: 100,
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
        
        alert(errorMessage);
      }
    };
    
    loadUsers();
  }, [searchTerm, statusFilter, roleFilter]);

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
        alert('Không tìm thấy user');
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
      
      // Reload users after update - sử dụng cùng logic mapping như trong useEffect
      // Map role filter: frontend uses 'user' but backend uses 'attendee'
      let backendRoleFilter = roleFilter;
      if (roleFilter === 'user') {
        backendRoleFilter = 'attendee';
      }
      
      const response = await adminService.getAllUsers({
        page: 1,
        limit: 100,
        search: searchTerm || undefined,
        role: backendRoleFilter !== 'all' ? backendRoleFilter : undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        includeInactive: true,
      });
      
      const mappedUsers: User[] = response.users.map(mapAdminUserToUser);
      setUsers(mappedUsers);
      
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
      const errorMessage = error.message || t('user.updateError') || 'Không thể cập nhật user';
      alert(errorMessage);
    }
  };

  const handleDeleteUsers = async () => {
    // ⚠️ LƯU Ý: Backend hiện tại chỉ hỗ trợ soft delete (deactivate), không xóa khỏi DB
    if (!window.confirm(
      `⚠️ LƯU Ý: Hành động này chỉ VÔ HIỆU HÓA (chặn) ${selectedUsers.length} tài khoản đã chọn.\n\n` +
      `Users sẽ bị chặn và không thể đăng nhập, nhưng dữ liệu vẫn còn trong database.\n\n` +
      `Bạn có chắc muốn tiếp tục?`
    )) {
      return;
    }
    
    try {
      console.log('⚠️ [UserManagement] Deactivating users (soft delete):', selectedUsers);
      console.log('ℹ️ [UserManagement] NOTE: Backend chỉ hỗ trợ soft delete, không xóa khỏi DB');
      
      // Deactivate all selected users (soft delete - chỉ set isActive: false)
      await Promise.all(selectedUsers.map(id => adminService.deactivateUser(id)));
      
      console.log('✅ [UserManagement] All users deactivated successfully (still in DB)');
      
      // Reload users after deletion - sử dụng cùng logic mapping như trong useEffect
      // Map role filter: frontend uses 'user' but backend uses 'attendee'
      let backendRoleFilter = roleFilter;
      if (roleFilter === 'user') {
        backendRoleFilter = 'attendee';
      }
      
      const response = await adminService.getAllUsers({
        page: 1,
        limit: 100,
        search: searchTerm || undefined,
        role: backendRoleFilter !== 'all' ? backendRoleFilter : undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        includeInactive: true,
      });
      
      const mappedUsers: User[] = response.users.map(mapAdminUserToUser);
      const deletedCount = selectedUsers.length;
      setUsers(mappedUsers);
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
      const errorMessage = error.message || t('user.deleteError') || 'Không thể xóa users';
      alert(errorMessage);
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return { text: t('user.roleAdmin'), color: '#ef4444', icon: '👑' };
      case 'organizer':
        return { text: t('user.roleOrganizer'), color: '#f59e0b', icon: '🎪' };
      case 'user':
        return { text: t('user.roleUser'), color: '#10b981', icon: '👤' };
      default:
        return { text: t('user.roleUser'), color: '#10b981', icon: '👤' };
    }
  };

  const openCreate = () => {
    setEditingUser(null);
    setForm({ name: '', email: '', role: 'user', status: 'active', avatar: '' });
    setShowAddModal(true);
  };

  const openEdit = (u: User) => {
    setEditingUser(u);
    setForm({ name: u.name, email: u.email, role: u.role, status: u.status, avatar: u.avatar || '' });
    setShowAddModal(true);
  };

  const saveUser = async () => {
    if (!form.name.trim() || !form.email.trim()) { 
      alert(t('user.enterNameAndEmail')); 
      return; 
    }
    
    try {
      if (editingUser) {
        // Update existing user
        await adminService.updateUser(editingUser.id, {
          name: form.name,
          email: form.email,
          role: form.role === 'user' ? 'attendee' : form.role,
          isActive: form.status === 'active',
        });
      } else {
        // Create new user - Note: Backend requires password, but we'll use a default
        // In real app, you should ask for password or generate one
        await adminService.createUser({
          name: form.name,
          email: form.email,
          password: 'TempPassword123!', // TODO: Should ask user for password or generate one
          role: form.role === 'user' ? 'attendee' : form.role,
        });
      }
      
      // Reload users after save - sử dụng cùng logic mapping như trong useEffect
      // Map role filter: frontend uses 'user' but backend uses 'attendee'
      let backendRoleFilter = roleFilter;
      if (roleFilter === 'user') {
        backendRoleFilter = 'attendee';
      }
      
      const response = await adminService.getAllUsers({
        page: 1,
        limit: 100,
        search: searchTerm || undefined,
        role: backendRoleFilter !== 'all' ? backendRoleFilter : undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        includeInactive: true,
      });
      
      const mappedUsers: User[] = response.users.map(mapAdminUserToUser);
      setUsers(mappedUsers);
      setShowAddModal(false);
    } catch (error: any) {
      console.error('❌ [UserManagement] Error saving user:', error);
      console.error('❌ [UserManagement] Error message:', error.message);
      
      // Hiển thị error message từ API hoặc fallback
      const errorMessage = error.message || t('user.saveError') || 'Không thể lưu user';
      alert(errorMessage);
    }
  };

  const deleteOne = async (id: string) => {
    const user = users.find(u => u.id === id);
    const userName = user?.name || user?.email || 'user này';
    
    // ⚠️ LƯU Ý: Backend hiện tại chỉ hỗ trợ soft delete (deactivate), không xóa khỏi DB
    // Để xóa vĩnh viễn, backend cần thêm hard delete endpoint
    if (!window.confirm(
      `⚠️ LƯU Ý: Hành động này chỉ VÔ HIỆU HÓA (chặn) tài khoản ${userName}.\n\n` +
      `User sẽ bị chặn và không thể đăng nhập, nhưng dữ liệu vẫn còn trong database.\n\n` +
      `Bạn có chắc muốn tiếp tục?`
    )) {
      return;
    }
    
    try {
      console.log('⚠️ [UserManagement] Deactivating user (soft delete):', id, userName);
      console.log('ℹ️ [UserManagement] NOTE: Backend chỉ hỗ trợ soft delete, không xóa khỏi DB');
      
      await adminService.deactivateUser(id);
      
      console.log('✅ [UserManagement] User deactivated successfully (still in DB)');
      
      // Reload users after deletion - sử dụng cùng logic mapping như trong useEffect
      // Map role filter: frontend uses 'user' but backend uses 'attendee'
      let backendRoleFilter = roleFilter;
      if (roleFilter === 'user') {
        backendRoleFilter = 'attendee';
      }
      
      const response = await adminService.getAllUsers({
        page: 1,
        limit: 100,
        search: searchTerm || undefined,
        role: backendRoleFilter !== 'all' ? backendRoleFilter : undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        includeInactive: true,
      });
      
      const mappedUsers: User[] = response.users.map(mapAdminUserToUser);
      setUsers(mappedUsers);
      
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
      const errorMessage = error.message || t('user.deleteError') || 'Không thể xóa user';
      alert(errorMessage);
    }
  };

  const openDetail = (u: User) => {
    setDetailUser(u);
  };

  // Removed sendPrivateNotification function as it's no longer needed

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return { text: t('user.statusActive'), color: '#10b981', icon: '✅' };
      case 'banned':
        return { text: t('user.statusBanned'), color: '#ef4444', icon: '🚫' };
      default:
        return { text: t('user.statusActive'), color: '#10b981', icon: '✅' };
    }
  };

  return (
    <div className="user-management">
      <AdminPageHeader 
        title={t('user.management')}
        rightContent={
          <button 
            className="btn btn-primary"
            onClick={openCreate}
          >
            <span className="btn-icon">➕</span>
            <span>{t('user.addUser')}</span>
          </button>
        }
      />

      <div className="filters-section">
        <div className="search-box">
          <input
            type="text"
            placeholder={t('user.searchPlaceholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <span className="search-icon">🔍</span>
        </div>
        
        <div className="filter-group">
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">{t('user.allStatuses')}</option>
            <option value="active">{t('user.statusActive')}</option>
            <option value="banned">{t('user.statusBanned')}</option>
          </select>
          
          <select 
            value={roleFilter} 
            onChange={(e) => setRoleFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">{t('user.allRoles')}</option>
            <option value="admin">{t('user.roleAdmin')}</option>
            <option value="organizer">{t('user.roleOrganizer')}</option>
            <option value="user">{t('user.roleUser')}</option>
          </select>
        </div>
      </div>

      <div className="actions-bar">
        <div className="selection-info">
          <span>
            {selectedUsers.length > 0 
              ? t('user.selectedCount', { count: selectedUsers.length })
              : t('user.selectToAction')
            }
          </span>
        </div>
        <div className="bulk-actions">
          <button 
            className="btn btn-danger"
            onClick={handleDeleteUsers}
            disabled={selectedUsers.length === 0}
            title="Vô hiệu hóa (chặn) các tài khoản đã chọn - dữ liệu vẫn còn trong DB"
          >
            <span className="btn-icon">🗑️</span>
            <span>{t('user.deleteSelected') || 'Vô hiệu hóa đã chọn'}</span>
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
          <div className="table-cell">{t('user.user')}</div>
          <div className="table-cell">{t('user.role')}</div>
          <div className="table-cell">{t('user.status')}</div>
          <div className="table-cell">{t('user.joinDate')}</div>
          <div className="table-cell">{t('user.lastActive')}</div>
          <div className="table-cell">{t('user.actions')}</div>
        </div>

        <div className="table-body">
          {filteredUsers.map(user => (
            <div 
              key={user.id} 
              className="table-row"
              onClick={() => openDetail(user)}
              style={{ cursor: 'pointer' }}
            >
              <div className="table-cell checkbox">
                <input
                  type="checkbox"
                  checked={selectedUsers.includes(user.id)}
                  onChange={(e) => {
                    e.stopPropagation();
                    handleSelectUser(user.id);
                  }}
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
                <span 
                  className="status-badge"
                  style={{ backgroundColor: getStatusBadge(user.status).color }}
                >
                  {getStatusBadge(user.status).text}
                </span>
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
                  title={t('user.edit')} 
                  onClick={(e) => {
                    e.stopPropagation();
                    openEdit(user);
                  }}
                >
                  ✏️
                </button>
                <button 
                  className={`btn btn-sm ${user.status === 'banned' ? 'btn-success' : 'btn-warning'}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleBanUser(user.id);
                  }}
                  title={user.status === 'banned' ? t('user.unban') : t('user.ban')}
                >
                  {user.status === 'banned' ? '✅' : '🚫'}
                </button>
                <button 
                  className="btn btn-sm btn-danger" 
                  title={t('user.delete') || 'Vô hiệu hóa (chặn tài khoản - dữ liệu vẫn còn trong DB)'} 
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteOne(user.id);
                  }}
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {filteredUsers.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">👥</div>
          <h3>{t('user.noUsersFound')}</h3>
          <p>{t('user.tryDifferentFilter')}</p>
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
                  <h3>{editingUser ? t('user.updateUser') : t('user.addNewUser')}</h3>
                  <p className="modal-subtitle">
                    {editingUser ? t('user.updateUserSubtitle') : t('user.addUserSubtitle')}
                  </p>
                </div>
              </div>
              <button className="close-btn" onClick={() => setShowAddModal(false)}>
                <span className="close-icon">✖</span>
              </button>
            </div>
            <div className="modal-body user-modal-body">
              <div className="form-section">
                <div className="form-group">
                  <label className="form-label">
                    {t('user.fullName')}
                  </label>
                  <div className="input-wrapper">
                    <input 
                      className="form-input" 
                      value={form.name} 
                      onChange={e => setForm({ ...form, name: e.target.value })}
                      placeholder={t('user.enterFullName')}
                    />
                    <div className="input-focus-line"></div>
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    {t('user.email')}
                  </label>
                  <div className="input-wrapper">
                    <input 
                      className="form-input" 
                      type="email"
                      value={form.email} 
                      onChange={e => setForm({ ...form, email: e.target.value })}
                      placeholder={t('user.enterEmail')}
                    />
                    <div className="input-focus-line"></div>
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    {t('user.role')}
                  </label>
                  <div className="select-wrapper">
                    <select 
                      className="form-select" 
                      value={form.role} 
                      onChange={e => setForm({ ...form, role: e.target.value as any })}
                    >
                      <option value="admin">{t('user.roleAdmin')}</option>
                      <option value="organizer">{t('user.roleOrganizer')}</option>
                      <option value="user">{t('user.roleUser')}</option>
                    </select>
                    <div className="select-arrow">▼</div>
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    {t('user.status')}
                  </label>
                  <div className="select-wrapper">
                    <select 
                      className="form-select" 
                      value={form.status} 
                      onChange={e => setForm({ ...form, status: e.target.value as any })}
                    >
                      <option value="active">{t('user.statusActive')}</option>
                      <option value="banned">{t('user.statusBanned')}</option>
                    </select>
                    <div className="select-arrow">▼</div>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    {t('user.avatar')}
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
                                title={t('user.removeImage') || 'Xóa ảnh'}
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
                              {t('user.changeImage') || 'Thay đổi ảnh'}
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
                              {t('user.removeImage') || 'Xóa ảnh'}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="file-upload-placeholder">
                          <div className="upload-icon">📁</div>
                          <span className="file-text">{t('user.clickOrDrag') || 'Nhấp hoặc kéo thả ảnh vào đây'}</span>
                          <span className="file-hint">{t('user.imageHint') || 'JPG, PNG hoặc GIF (tối đa 5MB)'}</span>
                          <button
                            type="button"
                            className="browse-btn"
                            onClick={() => document.getElementById('avatar-upload-input')?.click()}
                          >
                            {t('user.browse') || 'Chọn ảnh'}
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
                <button className="btn btn-cancel" onClick={() => setShowAddModal(false)}>
                  {t('user.cancel')}
                </button>
                <button className="btn btn-save" onClick={saveUser}>
                  {editingUser ? t('user.save') : t('user.create')}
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
                <h3>{t('user.userDetail')}</h3>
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
                        {t('user.fullName')}:
                      </span>
                      <span className="info-value">{detailUser.name}</span>
                    </div>
                    
                    <div className="info-row">
                      <span className="info-label">
                        {t('user.email')}:
                      </span>
                      <span className="info-value">{detailUser.email}</span>
                    </div>
                    
                    <div className="info-row">
                      <span className="info-label">
                        {t('user.role')}:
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
                        {t('user.status')}:
                      </span>
                      <span 
                        className="status-badge"
                        style={{ backgroundColor: getStatusBadge(detailUser.status).color }}
                      >
                        {getStatusBadge(detailUser.status).text}
                      </span>
                    </div>
                    
                    <div className="info-row">
                      <span className="info-label">
                        {t('user.joinDate')}:
                      </span>
                      <span className="info-value">
                        {new Date(detailUser.joinDate).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                    
                    <div className="info-row">
                      <span className="info-label">
                        {t('user.lastActive')}:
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
                <button className="btn btn-secondary" onClick={() => setDetailUser(null)}>
                  {t('user.close')}
                </button>
                <button className="btn btn-primary" onClick={() => { setDetailUser(null); openEdit(detailUser); }}>
                  {t('user.edit')}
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
