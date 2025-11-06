import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import adminService, { AdminUser } from '../../../services/adminService';
import './UserManagement.scss';

// UserManagement CHỈ dùng API thật từ backend để hiển thị users thật từ database
// TUYỆT ĐỐI KHÔNG dùng mock data trong admin panel
// Mock data chỉ dùng để login test (admin/organizer/user accounts)
// Users từ: đăng ký thường, login bằng Google, login bằng password - TẤT CẢ đều từ database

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
  // Removed notifyForm state as it's no longer needed

  // Load users từ API thật - TUYỆT ĐỐI KHÔNG dùng mock data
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
        
        // CHỈ dùng API thật từ backend - TUYỆT ĐỐI KHÔNG merge với mock data
        const response = await adminService.getAllUsers({
          page: 1,
          limit: 100,
          search: searchTerm || undefined,
          role: roleFilter !== 'all' ? roleFilter : undefined,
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
        
        // Map API response to component User interface
        const mappedUsers: User[] = response.users.map((user: any) => {
          // MongoDB uses _id, convert to id for frontend
          const userId = user._id 
            ? (typeof user._id === 'object' ? String(user._id) : user._id.toString())
            : (user.id ? String(user.id) : 'unknown');
          
          // MongoDB uses createdAt (from timestamps: true)
          const createdAt = user.createdAt || user.created_at;
          const joinDate = createdAt 
            ? new Date(createdAt).toISOString().split('T')[0] 
            : new Date().toISOString().split('T')[0];
          
          // MongoDB uses lastLoginAt (from model schema)
          const lastLogin = user.lastLoginAt || user.lastLogin || user.last_login;
          const lastActive = lastLogin 
            ? new Date(lastLogin).toISOString().split('T')[0] 
            : joinDate; // Fallback to joinDate if no lastLogin
          
          const mappedUser: User = {
            id: userId,
            name: user.name || user.fullName || 'Unknown',
            email: user.email || '',
            avatar: user.avatar || '',
            role: user.role === 'attendee' ? 'user' : (user.role || 'user'),
            status: user.isActive !== false ? 'active' : 'banned', // Default to active if not specified
            joinDate,
            lastActive,
          };
          
          console.log('👤 Mapped user from API:', { 
            id: mappedUser.id, 
            email: mappedUser.email, 
            name: mappedUser.name,
            role: mappedUser.role,
            isActive: user.isActive,
            isVerified: user.isVerified,
            googleId: user.googleId ? 'Yes' : 'No',
            createdAt: user.createdAt,
            lastLoginAt: user.lastLoginAt
          });
          return mappedUser;
        });
        
        console.log('✅ Successfully loaded users from API, total:', mappedUsers.length);
        console.log('📋 Users list:', mappedUsers.map(u => ({ email: u.email, name: u.name, role: u.role })));
        setUsers(mappedUsers);
      } catch (error: any) {
        console.error('❌ Error loading users from API:', error);
        console.error('❌ Error details:', {
          message: error.message,
          response: error.response?.data,
          status: error.response?.status,
          url: error.config?.url,
          method: error.config?.method
        });
        
        // TUYỆT ĐỐI KHÔNG dùng mock data - chỉ hiển thị empty khi API fail
        // Mock data chỉ để login test, KHÔNG hiển thị trong admin panel
        console.error('❌ Không thể load users từ API. Vui lòng kiểm tra:');
        console.error('   1. Backend server có đang chạy không?');
        console.error('   2. Token authentication có hợp lệ không?');
        console.error('   3. User có quyền admin không?');
        
        // Hiển thị empty list - không dùng mock data
        setUsers([]);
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
      if (!user) return;
      
      await adminService.updateUser(userId, {
        isActive: user.status === 'banned',
      });
      
      // Reload users after update
      const response = await adminService.getAllUsers();
      const mappedUsers: User[] = response.users.map((user: AdminUser) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar || '',
        role: user.role === 'attendee' ? 'user' : user.role,
        status: user.isActive ? 'active' : 'banned',
        joinDate: user.createdAt ? new Date(user.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        lastActive: user.lastLogin ? new Date(user.lastLogin).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      }));
      setUsers(mappedUsers);
    } catch (error) {
      console.error('Error updating user:', error);
      alert(t('user.updateError') || 'Không thể cập nhật user');
    }
  };

  const handleDeleteUsers = async () => {
    if (!window.confirm(t('user.deleteConfirm') || 'Bạn có chắc muốn xóa các user đã chọn?')) {
      return;
    }
    
    try {
      // Delete all selected users
      await Promise.all(selectedUsers.map(id => adminService.deactivateUser(id)));
      
      // Reload users after deletion
      const response = await adminService.getAllUsers();
      const mappedUsers: User[] = response.users.map((user: AdminUser) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar || '',
        role: user.role === 'attendee' ? 'user' : user.role,
        status: user.isActive ? 'active' : 'banned',
        joinDate: user.createdAt ? new Date(user.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        lastActive: user.lastLogin ? new Date(user.lastLogin).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      }));
      setUsers(mappedUsers);
      setSelectedUsers([]);
    } catch (error) {
      console.error('Error deleting users:', error);
      alert(t('user.deleteError') || 'Không thể xóa users');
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
      
      // Reload users after save
      const response = await adminService.getAllUsers();
      const mappedUsers: User[] = response.users.map((user: AdminUser) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar || '',
        role: user.role === 'attendee' ? 'user' : user.role,
        status: user.isActive ? 'active' : 'banned',
        joinDate: user.createdAt ? new Date(user.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        lastActive: user.lastLogin ? new Date(user.lastLogin).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      }));
      setUsers(mappedUsers);
      setShowAddModal(false);
    } catch (error) {
      console.error('Error saving user:', error);
      alert(t('user.saveError') || 'Không thể lưu user');
    }
  };

  const deleteOne = async (id: string) => {
    if (!window.confirm(t('user.deleteConfirm') || 'Bạn có chắc muốn xóa user này?')) {
      return;
    }
    
    try {
      await adminService.deactivateUser(id);
      
      // Reload users after deletion
      const response = await adminService.getAllUsers();
      const mappedUsers: User[] = response.users.map((user: AdminUser) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar || '',
        role: user.role === 'attendee' ? 'user' : user.role,
        status: user.isActive ? 'active' : 'banned',
        joinDate: user.createdAt ? new Date(user.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        lastActive: user.lastLogin ? new Date(user.lastLogin).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      }));
      setUsers(mappedUsers);
    } catch (error) {
      console.error('Error deleting user:', error);
      alert(t('user.deleteError') || 'Không thể xóa user');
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
          >
            <span className="btn-icon">🗑️</span>
            <span>{t('user.deleteSelected')}</span>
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
                {new Date(user.lastActive).toLocaleDateString('vi-VN')}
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
                  title={t('user.delete')} 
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
                        {new Date(detailUser.lastActive).toLocaleDateString('vi-VN')}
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
