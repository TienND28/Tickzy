import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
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
  const [notifyForm, setNotifyForm] = useState({ title: '', content: '' });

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
        return { text: 'Admin', color: '#ef4444', icon: '👑' };
      case 'organizer':
        return { text: 'Organizer', color: '#f59e0b', icon: '🎪' };
      case 'user':
        return { text: 'User', color: '#10b981', icon: '👤' };
      default:
        return { text: 'User', color: '#10b981', icon: '👤' };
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
    if (!form.name.trim() || !form.email.trim()) { alert('Vui lòng nhập tên và email'); return; }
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
    setNotifyForm({ title: '', content: '' });
  };

  const sendPrivateNotification = () => {
    if (!notifyForm.title.trim() || !notifyForm.content.trim()) { alert('Nhập tiêu đề và nội dung'); return; }
    alert(`Đã gửi thông báo riêng tới ${detailUser?.name}`);
    setDetailUser(null);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return { text: 'Hoạt động', color: '#10b981', icon: '✅' };
      case 'banned':
        return { text: 'Bị cấm', color: '#ef4444', icon: '🚫' };
      default:
        return { text: 'Hoạt động', color: '#10b981', icon: '✅' };
    }
  };

  return (
    <div className="user-management">
      <div className="page-header">
        <div className="header-left">
          <Link to="/admin/dashboard" className="back-btn">
            <span className="back-icon">←</span>
            <span>Quay lại Dashboard</span>
          </Link>
          <h1 className="page-title">Quản lý User</h1>
        </div>
        <div className="header-right">
          <button 
            className="btn btn-primary"
            onClick={openCreate}
          >
            <span className="btn-icon">➕</span>
            <span>Thêm User</span>
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div className="search-box">
          <input
            type="text"
            placeholder="Tìm kiếm theo tên hoặc email..."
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
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Hoạt động</option>
            <option value="banned">Bị cấm</option>
          </select>
          
          <select 
            value={roleFilter} 
            onChange={(e) => setRoleFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">Tất cả vai trò</option>
            <option value="admin">Admin</option>
            <option value="organizer">Organizer</option>
            <option value="user">User</option>
          </select>
        </div>
      </div>

      <div className="actions-bar">
        <div className="selection-info">
          <span>
            {selectedUsers.length > 0 
              ? `${selectedUsers.length} người dùng được chọn`
              : 'Chọn người dùng để thực hiện hành động'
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
            <span>Xóa đã chọn</span>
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
            <div key={user.id} className="table-row">
              <div className="table-cell checkbox">
                <input
                  type="checkbox"
                  checked={selectedUsers.includes(user.id)}
                  onChange={() => handleSelectUser(user.id)}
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
                  {getRoleBadge(user.role).icon} {getRoleBadge(user.role).text}
                </span>
              </div>

              <div className="table-cell">
                <span 
                  className="status-badge"
                  style={{ backgroundColor: getStatusBadge(user.status).color }}
                >
                  {getStatusBadge(user.status).icon} {getStatusBadge(user.status).text}
                </span>
              </div>

              <div className="table-cell">
                {new Date(user.joinDate).toLocaleDateString('vi-VN')}
              </div>

              <div className="table-cell">
                {new Date(user.lastActive).toLocaleDateString('vi-VN')}
              </div>

              <div className="table-cell actions">
                <button className="btn btn-sm btn-primary" title="Chỉnh sửa" onClick={() => openEdit(user)}>✏️</button>
                <button 
                  className={`btn btn-sm ${user.status === 'banned' ? 'btn-success' : 'btn-warning'}`}
                  onClick={() => handleBanUser(user.id)}
                  title={user.status === 'banned' ? 'Bỏ cấm' : 'Cấm tài khoản'}
                >
                  {user.status === 'banned' ? '✅' : '🚫'}
                </button>
                <button className="btn btn-sm btn-info" title="Chi tiết" onClick={() => openDetail(user)}>ℹ️</button>
                <button className="btn btn-sm btn-danger" title="Xóa" onClick={() => deleteOne(user.id)}>🗑️</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {filteredUsers.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">👥</div>
          <h3>Không tìm thấy người dùng</h3>
          <p>Thử thay đổi bộ lọc hoặc tìm kiếm khác</p>
        </div>
      )}

      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>{editingUser ? 'Cập nhật người dùng' : 'Thêm người dùng'}</h3>
              <button className="close" onClick={() => setShowAddModal(false)}>✖</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label>Họ tên</label>
                  <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input className="form-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Vai trò</label>
                  <select className="form-input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as any })}>
                    <option value="admin">Admin</option>
                    <option value="organizer">Organizer</option>
                    <option value="user">User</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Trạng thái</label>
                  <select className="form-input" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as any })}>
                    <option value="active">Hoạt động</option>
                    <option value="banned">Bị cấm</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Hủy</button>
              <button className="btn btn-primary" onClick={saveUser}>{editingUser ? 'Lưu' : 'Tạo'}</button>
            </div>
          </div>
        </div>
      )}

      {detailUser && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Chi tiết người dùng</h3>
              <button className="close" onClick={() => setDetailUser(null)}>✖</button>
            </div>
            <div className="modal-body">
              <p><strong>Tên:</strong> {detailUser.name}</p>
              <p><strong>Email:</strong> {detailUser.email}</p>
              <div className="form-group">
                <label>Tiêu đề thông báo</label>
                <input className="form-input" value={notifyForm.title} onChange={e => setNotifyForm({ ...notifyForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Nội dung</label>
                <textarea className="form-textarea" rows={4} value={notifyForm.content} onChange={e => setNotifyForm({ ...notifyForm, content: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDetailUser(null)}>Đóng</button>
              <button className="btn btn-primary" onClick={sendPrivateNotification}>Gửi thông báo</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
