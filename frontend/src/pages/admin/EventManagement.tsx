import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import EventCategoryManager from '../../components/admin/EventCategoryManager';
import './EventManagement.scss';

interface Event {
  id: string;
  title: string;
  description: string;
  image?: string;
  price: number;
  ticketsAvailable: number;
  ticketsSold: number;
  date: string;
  location: string;
  category: string;
  status: 'active' | 'inactive' | 'cancelled';
  organizer: string;
}

interface EventCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  isActive: boolean;
}

const EventManagement: React.FC = () => {
  const { t } = useTranslation();
  const [events, setEvents] = useState<Event[]>([]);
  const [categories, setCategories] = useState<EventCategory[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    price: 0,
    ticketsAvailable: 0,
    date: '',
    location: '',
    category: 'conference',
    organizer: '',
    image: ''
  });

  // Mock data - in real app, this would come from API
  useEffect(() => {
    const mockEvents: Event[] = [
      {
        id: '1',
        title: 'Tech Conference 2024',
        description: 'Hội nghị công nghệ lớn nhất năm với các chuyên gia hàng đầu',
        image: '',
        price: 500000,
        ticketsAvailable: 200,
        ticketsSold: 150,
        date: '2024-12-15',
        location: 'Hà Nội',
        category: 'conference',
        status: 'active',
        organizer: 'Nguyễn Văn A'
      },
      {
        id: '2',
        title: 'React Workshop',
        description: 'Workshop học React từ cơ bản đến nâng cao',
        image: '',
        price: 300000,
        ticketsAvailable: 50,
        ticketsSold: 30,
        date: '2024-12-20',
        location: 'TP. Hồ Chí Minh',
        category: 'workshop',
        status: 'active',
        organizer: 'Trần Thị B'
      },
      {
        id: '3',
        title: 'Startup Meetup',
        description: 'Gặp gỡ và chia sẻ kinh nghiệm khởi nghiệp',
        image: '',
        price: 0,
        ticketsAvailable: 100,
        ticketsSold: 80,
        date: '2024-12-26',
        location: 'Đà Nẵng',
        category: 'meetup',
        status: 'active',
        organizer: 'Lê Văn C'
      }
    ];
    setEvents(mockEvents);
  }, []);

  const filteredEvents = events.filter(event => {
    const matchesSearch = event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         event.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || event.category === categoryFilter;
    const matchesStatus = statusFilter === 'all' || event.status === statusFilter;
    
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const handleSelectEvent = (eventId: string) => {
    setSelectedEvents(prev => 
      prev.includes(eventId) 
        ? prev.filter(id => id !== eventId)
        : [...prev, eventId]
    );
  };

  // const handleSelectAll = () => {
  //   if (selectedEvents.length === filteredEvents.length) {
  //     setSelectedEvents([]);
  //   } else {
  //     setSelectedEvents(filteredEvents.map(event => event.id));
  //   }
  // };

  const handleDeleteEvents = () => {
    setEvents(prev => prev.filter(event => !selectedEvents.includes(event.id)));
    setSelectedEvents([]);
  };

  const openCreate = () => {
    setEditingEvent(null);
    setForm({
      title: '', description: '', price: 0, ticketsAvailable: 0, 
      date: '', location: '', category: 'conference', organizer: '', image: ''
    });
    setShowAddModal(true);
  };

  const openEdit = (event: Event) => {
    setEditingEvent(event);
    setForm({
      title: event.title,
      description: event.description,
      price: event.price,
      ticketsAvailable: event.ticketsAvailable,
      date: event.date,
      location: event.location,
      category: event.category,
      organizer: event.organizer,
      image: event.image || ''
    });
    setShowAddModal(true);
  };

  const saveEvent = () => {
    if (!form.title.trim() || !form.description.trim()) { 
      alert('Vui lòng nhập tiêu đề và mô tả'); 
      return; 
    }
    if (editingEvent) {
      setEvents(prev => prev.map(e => e.id === editingEvent.id ? {
        ...e,
        title: form.title,
        description: form.description,
        price: form.price,
        ticketsAvailable: form.ticketsAvailable,
        date: form.date,
        location: form.location,
        category: form.category,
        organizer: form.organizer,
        image: form.image
      } : e));
    } else {
      const newEvent: Event = {
        id: Date.now().toString(),
        title: form.title,
        description: form.description,
        price: form.price,
        ticketsAvailable: form.ticketsAvailable,
        ticketsSold: 0,
        date: form.date,
        location: form.location,
        category: form.category,
        status: 'active',
        organizer: form.organizer,
        image: form.image
      };
      setEvents(prev => [newEvent, ...prev]);
    }
    setShowAddModal(false);
  };

  const deleteOne = (id: string) => {
    setEvents(prev => prev.filter(e => e.id !== id));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setForm(prev => ({ ...prev, image: event.target?.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const getCategoryBadge = (categoryId: string) => {
    const category = categories.find(cat => cat.id === categoryId);
    if (category) {
      return { text: category.name, color: category.color, icon: category.icon };
    }
    return { text: 'Khác', color: '#6b7280', icon: '📅' };
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return { text: 'Hoạt động', color: '#10b981', icon: '✅' };
      case 'inactive':
        return { text: 'Tạm dừng', color: '#f59e0b', icon: '⏸️' };
      case 'cancelled':
        return { text: 'Đã hủy', color: '#ef4444', icon: '❌' };
      default:
        return { text: 'Hoạt động', color: '#10b981', icon: '✅' };
    }
  };

  const formatPrice = (price: number) => {
    if (price === 0) return 'Miễn phí';
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(price);
  };

  return (
    <div className="event-management">
      <div className="page-header">
        <div className="header-left">
          <Link to="/admin/dashboard" className="back-btn">
            <span className="back-icon">←</span>
            <span>Quay lại Dashboard</span>
          </Link>
          <h1 className="page-title">Quản lý Sự kiện</h1>
        </div>
        <div className="header-right">
          <button 
            className="btn btn-secondary"
            onClick={() => setShowCategoryManager(true)}
          >
            <span className="btn-icon">🏷️</span>
            <span>Quản lý loại sự kiện</span>
          </button>
          <button 
            className="btn btn-primary"
            onClick={openCreate}
          >
            <span className="btn-icon">➕</span>
            <span>Tạo sự kiện</span>
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div className="search-box">
          <input
            type="text"
            placeholder="Tìm kiếm sự kiện..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <span className="search-icon">🔍</span>
        </div>
        
        <div className="filter-group">
          <select 
            value={categoryFilter} 
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">Tất cả loại</option>
            {categories.filter(cat => cat.isActive).map(category => (
              <option key={category.id} value={category.id}>
                {category.icon} {category.name}
              </option>
            ))}
          </select>
          
          <select 
            value={statusFilter} 
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Hoạt động</option>
            <option value="inactive">Tạm dừng</option>
            <option value="cancelled">Đã hủy</option>
          </select>
        </div>
      </div>

      <div className="actions-bar">
        <div className="selection-info">
          <span>
            {selectedEvents.length > 0 
              ? `${selectedEvents.length} sự kiện được chọn`
              : 'Chọn sự kiện để thực hiện hành động'
            }
          </span>
        </div>
        <div className="bulk-actions">
          <button 
            className="btn btn-danger"
            onClick={handleDeleteEvents}
            disabled={selectedEvents.length === 0}
          >
            <span className="btn-icon">🗑️</span>
            <span>Xóa đã chọn</span>
          </button>
        </div>
      </div>

      <div className="events-grid">
        {filteredEvents.map(event => (
          <div key={event.id} className="event-card">
            <div className="card-header">
              <div className="card-checkbox">
                <input
                  type="checkbox"
                  checked={selectedEvents.includes(event.id)}
                  onChange={() => handleSelectEvent(event.id)}
                />
              </div>
              <div className="card-actions">
                <button className="btn btn-sm btn-primary" title="Chỉnh sửa" onClick={() => openEdit(event)}>
                  ✏️
                </button>
                <button className="btn btn-sm btn-danger" title="Xóa" onClick={() => deleteOne(event.id)}>
                  🗑️
                </button>
              </div>
            </div>

            <div className="card-image">
              {event.image ? (
                <img src={event.image} alt={event.title} />
              ) : (
                <div className="image-placeholder">
                  <span className="placeholder-icon">🎪</span>
                </div>
              )}
            </div>

            <div className="card-content">
              <div className="event-category">
                <span 
                  className="category-badge"
                  style={{ backgroundColor: getCategoryBadge(event.category).color }}
                >
                  {getCategoryBadge(event.category).icon} {getCategoryBadge(event.category).text}
                </span>
                <span 
                  className="status-badge"
                  style={{ backgroundColor: getStatusBadge(event.status).color }}
                >
                  {getStatusBadge(event.status).icon} {getStatusBadge(event.status).text}
                </span>
              </div>

              <h3 className="event-title">{event.title}</h3>
              <p className="event-description">{event.description}</p>

              <div className="event-details">
                <div className="detail-item">
                  <span className="detail-icon">📅</span>
                  <span className="detail-text">{new Date(event.date).toLocaleDateString('vi-VN')}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-icon">📍</span>
                  <span className="detail-text">{event.location}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-icon">👤</span>
                  <span className="detail-text">{event.organizer}</span>
                </div>
              </div>

              <div className="event-pricing">
                <div className="price-info">
                  <span className="price-label">Giá vé:</span>
                  <span className="price-value">{formatPrice(event.price)}</span>
                </div>
                <div className="ticket-info">
                  <span className="ticket-sold">{event.ticketsSold}</span>
                  <span className="ticket-separator">/</span>
                  <span className="ticket-total">{event.ticketsAvailable}</span>
                  <span className="ticket-label">vé</span>
                </div>
              </div>

              <div className="ticket-progress">
                <div className="progress-bar">
                  <div 
                    className="progress-fill"
                    style={{ 
                      width: `${(event.ticketsSold / event.ticketsAvailable) * 100}%` 
                    }}
                  ></div>
                </div>
                <span className="progress-text">
                  {Math.round((event.ticketsSold / event.ticketsAvailable) * 100)}% đã bán
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredEvents.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">🎪</div>
          <h3>Không tìm thấy sự kiện</h3>
          <p>Thử thay đổi bộ lọc hoặc tìm kiếm khác</p>
        </div>
      )}

      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>{editingEvent ? 'Cập nhật sự kiện' : 'Tạo sự kiện mới'}</h3>
              <button className="close" onClick={() => setShowAddModal(false)}>✖</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Tiêu đề sự kiện</label>
                <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Mô tả</label>
                <textarea className="form-textarea" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Giá vé (VNĐ)</label>
                  <input type="number" className="form-input" value={form.price} onChange={e => setForm({ ...form, price: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label>Số vé có sẵn</label>
                  <input type="number" className="form-input" value={form.ticketsAvailable} onChange={e => setForm({ ...form, ticketsAvailable: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Ngày diễn ra</label>
                  <input type="date" className="form-input" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Địa điểm</label>
                  <input className="form-input" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Loại sự kiện</label>
                  <select className="form-input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                    {categories.filter(cat => cat.isActive).map(category => (
                      <option key={category.id} value={category.id}>
                        {category.icon} {category.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Người tổ chức</label>
                  <input className="form-input" value={form.organizer} onChange={e => setForm({ ...form, organizer: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label>Ảnh sự kiện</label>
                <input type="file" accept="image/*" onChange={handleImageUpload} className="form-input" />
                {form.image && (
                  <div className="image-preview">
                    <img src={form.image} alt="Preview" style={{ width: '100px', height: '100px', objectFit: 'cover', borderRadius: '8px', marginTop: '8px' }} />
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Hủy</button>
              <button className="btn btn-primary" onClick={saveEvent}>{editingEvent ? 'Lưu' : 'Tạo'}</button>
            </div>
          </div>
        </div>
      )}

      {showCategoryManager && (
        <div className="modal-overlay">
          <div className="category-modal">
            <div className="modal-header">
              <h3>Quản lý loại sự kiện</h3>
              <button className="close" onClick={() => setShowCategoryManager(false)}>✖</button>
            </div>
            <div className="modal-body">
              <EventCategoryManager onCategoryChange={setCategories} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EventManagement;
