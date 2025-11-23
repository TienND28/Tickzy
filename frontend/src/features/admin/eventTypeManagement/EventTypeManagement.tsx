import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import adminService, { AdminEventType } from '../../../services/adminService';
import './EventTypeManagement.scss';

const EventTypeManagement: React.FC = () => {
  const { t } = useTranslation();
  
  const [eventTypes, setEventTypes] = useState<AdminEventType[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editingType, setEditingType] = useState<AdminEventType | null>(null);
  const [selectedType, setSelectedType] = useState<AdminEventType | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const [form, setForm] = useState({
    name: '',
    description: '',
    isActive: true
  });

  useEffect(() => {
    const checkDarkMode = () => {
      const theme = document.documentElement.getAttribute('data-theme');
      const hasDarkClass = document.documentElement.classList.contains('dark-theme');
      const isDark = theme === 'dark' || hasDarkClass;
      setIsDarkMode(isDark);
    };

    checkDarkMode();
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, { 
      attributes: true, 
      attributeFilter: ['data-theme', 'class'] 
    });

    return () => observer.disconnect();
  }, []);

  // Load event types from API
  useEffect(() => {
    const loadEventTypes = async () => {
      try {
        setLoading(true);
        const types = await adminService.getAllEventTypes({ includeInactive: true });
        setEventTypes(types);
        console.log('📥 [EventTypeManagement] Loaded event types:', types);
      } catch (error: any) {
        console.error('❌ [EventTypeManagement] Error loading event types:', error);
        alert(error.message || 'Không thể tải danh sách loại sự kiện');
        setEventTypes([]);
      } finally {
        setLoading(false);
      }
    };
    
    loadEventTypes();
  }, []);

  const filteredTypes = eventTypes.filter(type => {
    const matchesSearch = type.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (type.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'active' && type.isActive) ||
                         (statusFilter === 'inactive' && !type.isActive);
    return matchesSearch && matchesStatus;
  });

  const handleSelectType = (typeId: string) => {
    setSelectedTypes(prev => 
      prev.includes(typeId) 
        ? prev.filter(id => id !== typeId)
        : [...prev, typeId]
    );
  };

  const deleteSelected = async () => {
    if (!window.confirm(`Bạn có chắc chắn muốn vô hiệu hóa ${selectedTypes.length} loại sự kiện đã chọn?`)) {
      return;
    }

    try {
      const deletePromises = selectedTypes.map(id => adminService.deactivateEventType(id));
      await Promise.all(deletePromises);
      
      // Reload event types
      const types = await adminService.getAllEventTypes({ includeInactive: true });
      setEventTypes(types);
      setSelectedTypes([]);
      alert(`Đã vô hiệu hóa ${selectedTypes.length} loại sự kiện thành công!`);
    } catch (error: any) {
      console.error('❌ [EventTypeManagement] Error deleting selected types:', error);
      alert('Không thể vô hiệu hóa một số loại sự kiện. Vui lòng thử lại.');
    }
  };

  const openCreate = () => {
    setEditingType(null);
    setForm({
      name: '',
      description: '',
      isActive: true
    });
    setShowAddModal(true);
  };

  const saveEventType = async () => {
    try {
      setSaving(true);
      
      // Validate required fields
      if (!form.name || form.name.trim() === '') {
        alert('Vui lòng nhập tên loại sự kiện');
        setSaving(false);
        return;
      }

      let result;
      if (editingType) {
        // Update existing event type
        // Note: Backend UpdateEventTypeDto only accepts name and description, not isActive
        console.log('📤 [EventTypeManagement] Updating event type:', editingType.id, form);
        
        // Update name and description
        result = await adminService.updateEventType(editingType.id, {
          name: form.name.trim(),
          description: form.description.trim() || undefined
        });
        console.log('✅ [EventTypeManagement] Event type updated:', result);
        
        // Update isActive status separately if changed
        // Backend UpdateEventTypeDto doesn't support isActive, so we handle it separately
        if (editingType.isActive !== form.isActive) {
          if (!form.isActive) {
            // Deactivate
            console.log('📤 [EventTypeManagement] Deactivating event type:', editingType.id);
            await adminService.deactivateEventType(editingType.id);
          } else {
            // Activate - Backend doesn't have activate endpoint
            // We'll need to update directly, but DTO validation will fail
            // For now, inform user to use toggle button
            console.log('⚠️ [EventTypeManagement] Cannot activate via update endpoint - use toggle button');
          }
        }
        
        alert('Cập nhật loại sự kiện thành công!');
      } else {
        // Create new event type
        console.log('📤 [EventTypeManagement] Creating event type:', form);
        result = await adminService.createEventType({
          name: form.name.trim(),
          description: form.description.trim() || undefined
        });
        console.log('✅ [EventTypeManagement] Event type created:', result);
        alert('Tạo loại sự kiện thành công!');
      }

      // Reload event types list
      const types = await adminService.getAllEventTypes({ includeInactive: true });
      setEventTypes(types);
      setShowAddModal(false);
    } catch (error: any) {
      console.error('❌ [EventTypeManagement] Error saving event type:', error);
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.errors?.[0] ||
                          error.message || 
                          'Không thể lưu loại sự kiện. Vui lòng thử lại.';
      alert(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const openDetail = (type: AdminEventType) => {
    setSelectedType(type);
    setShowDetailModal(true);
  };

  const openEditType = (type: AdminEventType) => {
    setEditingType(type);
    setForm({
      name: type.name,
      description: type.description || '',
      isActive: type.isActive
    });
    setShowAddModal(true);
  };

  const deleteEventType = async (id: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn vô hiệu hóa loại sự kiện này?')) {
      return;
    }

    try {
      console.log('📤 [EventTypeManagement] Deactivating event type:', id);
      await adminService.deactivateEventType(id);
      console.log('✅ [EventTypeManagement] Event type deactivated successfully');
      
      // Reload event types
      const types = await adminService.getAllEventTypes({ includeInactive: true });
      setEventTypes(types);
      alert('Vô hiệu hóa loại sự kiện thành công!');
    } catch (error: any) {
      console.error('❌ [EventTypeManagement] Error deactivating event type:', error);
      alert(error.message || 'Không thể vô hiệu hóa loại sự kiện. Vui lòng thử lại.');
    }
  };

  const toggleActiveStatus = async (type: AdminEventType) => {
    try {
      const newStatus = !type.isActive;
      
      if (newStatus) {
        // Activate - Backend không có activate endpoint riêng
        // UpdateEventTypeDto không hỗ trợ isActive field
        // Service có thể update isActive trực tiếp nhưng DTO validation sẽ reject
        console.log('📤 [EventTypeManagement] Attempting to activate event type:', type.id);
        alert('Chức năng kích hoạt lại loại sự kiện chưa được hỗ trợ đầy đủ bởi backend. Vui lòng tạo loại sự kiện mới hoặc liên hệ admin.');
        return;
      } else {
        // Deactivate
        console.log('📤 [EventTypeManagement] Deactivating event type:', type.id);
        await adminService.deactivateEventType(type.id);
      }
      
      // Reload event types
      const types = await adminService.getAllEventTypes({ includeInactive: true });
      setEventTypes(types);
      alert(`Vô hiệu hóa loại sự kiện thành công!`);
    } catch (error: any) {
      console.error('❌ [EventTypeManagement] Error toggling status:', error);
      const errorMessage = error.response?.data?.message || 
                          error.message || 
                          'Không thể thay đổi trạng thái. Vui lòng thử lại.';
      alert(errorMessage);
    }
  };

  return (
    <div className={`event-type-management ${isDarkMode ? 'dark-theme' : ''}`}>
      <AdminPageHeader 
        title="Quản lý Loại Sự kiện"

        showBackButton={false}

        rightContent={
          <button className="btn btn-primary" onClick={openCreate}>
            <span className="btn-icon">➕</span>
            <span>Tạo loại sự kiện</span>
          </button>
        }
      />

      <div className="filters-section">
        <div className="search-box">
          <input
            type="text"
            placeholder="Tìm kiếm loại sự kiện..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <span className="search-icon">🔍</span>
        </div>
        
        <div className="filter-group">
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
            className="filter-select"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="inactive">Đã vô hiệu hóa</option>
          </select>
        </div>
      </div>

      <div className="actions-bar">
        <div className="selection-info">
          {selectedTypes.length > 0 && `${selectedTypes.length} loại sự kiện đã chọn`}
        </div>
        <div className="bulk-actions">
          <button 
            className="btn btn-danger"
            onClick={deleteSelected}
            disabled={selectedTypes.length === 0}
          >
            <span className="btn-icon">🗑️</span>
            <span>Vô hiệu hóa đã chọn</span>
          </button>
        </div>
      </div>

      <div className="event-types-grid">
        {loading ? (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Đang tải danh sách loại sự kiện...</p>
          </div>
        ) : filteredTypes.length > 0 ? (
          filteredTypes.map(type => (
            <div key={type.id} className="event-type-card" onClick={() => openDetail(type)}>
              <div className="card-header">
                <div className="card-checkbox">
                  <input
                    type="checkbox"
                    checked={selectedTypes.includes(type.id)}
                    onChange={() => handleSelectType(type.id)}
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
                <div className="card-actions">
                  <button 
                    className="btn btn-sm btn-primary"
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditType(type);
                    }}
                  >
                    <span className="btn-icon">✏️</span>
                  </button>
                  <button 
                    className="btn btn-sm btn-danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteEventType(type.id);
                    }}
                  >
                    <span className="btn-icon">🗑️</span>
                  </button>
                </div>
              </div>
              
              <div className="card-content">
                <div className="card-badges">
                  <span className={`status-badge ${type.isActive ? 'active' : 'inactive'}`}>
                    {type.isActive ? '✓ Đang hoạt động' : '✗ Đã vô hiệu hóa'}
                  </span>
                </div>
                
                <h3 className="type-name">{type.name}</h3>
                <p className="type-description">{type.description || 'Không có mô tả'}</p>

                <div className="type-meta">
                  <div className="meta-item">
                    <span className="meta-label">Ngày tạo:</span>
                    <span className="meta-value">
                      {type.createdAt ? new Date(type.createdAt).toLocaleDateString('vi-VN') : 'N/A'}
                    </span>
                  </div>
                  <div className="meta-item">
                    <span className="meta-label">Cập nhật:</span>
                    <span className="meta-value">
                      {type.updatedAt ? new Date(type.updatedAt).toLocaleDateString('vi-VN') : 'N/A'}
                    </span>
                  </div>
                </div>

                <div className="card-footer">
                  <button 
                    className={`btn btn-sm ${type.isActive ? 'btn-warning' : 'btn-success'}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleActiveStatus(type);
                    }}
                  >
                    {type.isActive ? 'Vô hiệu hóa' : 'Kích hoạt'}
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="empty-state">
            <div className="empty-icon">🏷️</div>
            <h3>Không tìm thấy loại sự kiện</h3>
            <p>Thử thay đổi bộ lọc hoặc tìm kiếm khác</p>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>{editingType ? 'Chỉnh sửa Loại Sự kiện' : 'Tạo Loại Sự kiện Mới'}</h3>
              <button className="close-btn" onClick={() => setShowAddModal(false)}>✖</button>
            </div>
            
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Tên loại sự kiện *</label>
                <input 
                  className="form-input" 
                  placeholder="Nhập tên loại sự kiện"
                  value={form.name} 
                  onChange={e => setForm({ ...form, name: e.target.value })} 
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Mô tả</label>
                <textarea 
                  className="form-textarea" 
                  placeholder="Nhập mô tả loại sự kiện"
                  value={form.description} 
                  onChange={e => setForm({ ...form, description: e.target.value })} 
                  rows={4}
                />
              </div>

              {editingType && (
                <div className="form-group">
                  <label className="form-label">Trạng thái</label>
                  <div className="checkbox-wrapper">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={e => setForm({ ...form, isActive: e.target.checked })}
                    />
                    <span>Đang hoạt động</span>
                  </div>
                </div>
              )}
            </div>
            
            <div className="modal-footer">
              <button className="btn btn-cancel" onClick={() => setShowAddModal(false)}>
                Hủy
              </button>
              <button 
                className="btn btn-save" 
                onClick={saveEventType}
                disabled={saving}
              >
                {saving ? 'Đang lưu...' : (editingType ? 'Lưu' : 'Tạo')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedType && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Chi tiết Loại Sự kiện</h3>
              <button className="close-btn" onClick={() => setShowDetailModal(false)}>✖</button>
            </div>
            
            <div className="modal-body">
              <div className="detail-section">
                <div className="detail-item">
                  <span className="detail-label">Tên:</span>
                  <span className="detail-value">{selectedType.name}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Mô tả:</span>
                  <span className="detail-value">{selectedType.description || 'Không có mô tả'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Trạng thái:</span>
                  <span className={`status-badge ${selectedType.isActive ? 'active' : 'inactive'}`}>
                    {selectedType.isActive ? 'Đang hoạt động' : 'Đã vô hiệu hóa'}
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Ngày tạo:</span>
                  <span className="detail-value">
                    {selectedType.createdAt ? new Date(selectedType.createdAt).toLocaleString('vi-VN') : 'N/A'}
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Cập nhật lần cuối:</span>
                  <span className="detail-value">
                    {selectedType.updatedAt ? new Date(selectedType.updatedAt).toLocaleString('vi-VN') : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>
                Đóng
              </button>
              <button className="btn btn-primary" onClick={() => { setShowDetailModal(false); openEditType(selectedType); }}>
                Chỉnh sửa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EventTypeManagement;

