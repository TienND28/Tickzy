import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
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
  // Removed notifyForm state as it's no longer needed

  // Mock data - in real app, this would come from API
  useEffect(() => {
    const mockUsers: User[] = [
      {
        id: '1',
        name: 'Nguyễn Văn A',
        email: 'nguyenvana@example.com',
        avatar: '',
        role: 'user',
        status: 'active',
        joinDate: '2024-01-15',
        lastActive: '2024-10-20'
      },
      {
        id: '2',
        name: 'Trần Thị B',
        email: 'tranthib@example.com',
        avatar: '',
        role: 'organizer',
        status: 'active',
        joinDate: '2024-02-20',
        lastActive: '2024-10-19'
      },
      {
        id: '3',
        name: 'Lê Văn C',
        email: 'levanc@example.com',
        avatar: '',
        role: 'user',
        status: 'banned',
        joinDate: '2024-03-10',
        lastActive: '2024-10-15'
      }
    ];
    setUsers(mockUsers);
  }, []);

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

  const handleBanUser = (userId: string) => {
    setUsers(prev => prev.map(user => 
      user.id === userId 
        ? { ...user, status: user.status === 'banned' ? 'active' : 'banned' }
        : user
    ));
  };

  const handleDeleteUsers = () => {
    setUsers(prev => prev.filter(user => !selectedUsers.includes(user.id)));
    setSelectedUsers([]);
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

  const saveUser = () => {
    if (!form.name.trim() || !form.email.trim()) { alert(t('user.enterNameAndEmail')); return; }
    if (editingUser) {
      setUsers(prev => prev.map(u => u.id === editingUser.id ? { ...u, ...form } as User : u));
    } else {
      const newU: User = {
        id: Date.now().toString(),
        name: form.name,
        email: form.email,
        avatar: form.avatar,
        role: form.role,
        status: form.status,
        joinDate: new Date().toISOString().split('T')[0],
        lastActive: new Date().toISOString().split('T')[0]
      };
      setUsers(prev => [newU, ...prev]);
    }
    setShowAddModal(false);
  };

  const deleteOne = (id: string) => {
    setUsers(prev => prev.filter(u => u.id !== id));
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
