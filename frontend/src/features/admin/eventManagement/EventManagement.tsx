import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import EventCategoryManager from '../../../components/admin/EventCategoryManager';
import './EventManagement.scss';

interface Event {
  id: string;
  title: string;
  description: string;
  image?: string;
  price: number;
  ticketsAvailable: number;
  ticketsSold: number;
  startDate: string;
  endDate: string;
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
  
  const [events, setEvents] = useState<Event[]>([
    {
      id: '1',
      title: t('event.mockTechConferenceTitle'),
      description: t('event.mockTechConferenceDesc'),
      image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80',
      price: 500000,
      ticketsAvailable: 100,
      ticketsSold: 75,
      startDate: '2024-03-15',
      endDate: '2024-03-16',
      location: 'Ho Chi Minh City',
      category: 'conference',
      status: 'active',
      organizer: 'Tech Corp'
    },
    {
      id: '2',
      title: t('event.mockDesignWorkshopTitle'),
      description: t('event.mockDesignWorkshopDesc'),
      image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80',
      price: 200000,
      ticketsAvailable: 50,
      ticketsSold: 30,
      startDate: '2024-03-20',
      endDate: '2024-03-20',
      location: 'Hanoi',
      category: 'workshop',
      status: 'active',
      organizer: 'Design Studio'
    },
    {
      id: '3',
      title: t('event.mockStartupMeetupTitle'),
      description: t('event.mockStartupMeetupDesc'),
      image: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80',
      price: 0,
      ticketsAvailable: 200,
      ticketsSold: 150,
      startDate: '2024-03-25',
      endDate: '2024-03-25',
      location: 'Da Nang',
      category: 'meetup',
      status: 'active',
      organizer: 'Startup Hub'
    },
    {
      id: '4',
      title: 'AI & Machine Learning Summit',
      description: 'Hội nghị về trí tuệ nhân tạo và học máy với các chuyên gia hàng đầu',
      image: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80',
      price: 750000,
      ticketsAvailable: 150,
      ticketsSold: 120,
      startDate: '2024-04-10',
      endDate: '2024-04-12',
      location: 'Ho Chi Minh City',
      category: 'conference',
      status: 'active',
      organizer: 'AI Research Lab'
    },
    {
      id: '5',
      title: 'Digital Marketing Bootcamp',
      description: 'Khóa học intensive về digital marketing và social media strategy',
      image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80',
      price: 300000,
      ticketsAvailable: 80,
      ticketsSold: 45,
      startDate: '2024-04-15',
      endDate: '2024-04-17',
      location: 'Hanoi',
      category: 'workshop',
      status: 'active',
      organizer: 'Marketing Pro'
    },
    {
      id: '6',
      title: 'Blockchain & Crypto Meetup',
      description: 'Gặp gỡ và chia sẻ kiến thức về blockchain và cryptocurrency',
      image: 'https://images.unsplash.com/photo-1639762681485-074b7f938ba0?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80',
      price: 0,
      ticketsAvailable: 100,
      ticketsSold: 85,
      startDate: '2024-04-20',
      endDate: '2024-04-20',
      location: 'Da Nang',
      category: 'meetup',
      status: 'active',
      organizer: 'Crypto Community'
    }
  ]);

  const [categories, setCategories] = useState<EventCategory[]>([
    { id: 'conference', name: t('event.categoryConference'), description: t('event.categoryConferenceDesc'), icon: '🎤', color: '#3B82F6', isActive: true },
    { id: 'workshop', name: t('event.categoryWorkshop'), description: t('event.categoryWorkshopDesc'), icon: '🛠️', color: '#10B981', isActive: true },
    { id: 'meetup', name: t('event.categoryMeetup'), description: t('event.categoryMeetupDesc'), icon: '🤝', color: '#F59E0B', isActive: true }
  ]);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    price: 0,
    ticketsAvailable: 0,
    startDate: '',
    endDate: '',
    location: '',
    category: '',
    organizer: '',
    image: ''
  });

  useEffect(() => {
    const checkDarkMode = () => {
      const theme = document.documentElement.getAttribute('data-theme');
      const hasDarkClass = document.documentElement.classList.contains('dark-theme');
      const isDark = theme === 'dark' || hasDarkClass;
      console.log('Dark mode check:', { theme, hasDarkClass, isDark });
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

  // Update categories when language changes
  useEffect(() => {
    setCategories([
      { id: 'conference', name: t('event.categoryConference'), description: t('event.categoryConferenceDesc'), icon: '🎤', color: '#3B82F6', isActive: true },
      { id: 'workshop', name: t('event.categoryWorkshop'), description: t('event.categoryWorkshopDesc'), icon: '🛠️', color: '#10B981', isActive: true },
      { id: 'meetup', name: t('event.categoryMeetup'), description: t('event.categoryMeetupDesc'), icon: '🤝', color: '#F59E0B', isActive: true }
    ]);
  }, [t]);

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


  const deleteSelected = () => {
    if (window.confirm(t('event.deleteConfirm'))) {
      setEvents(prev => prev.filter(event => !selectedEvents.includes(event.id)));
      setSelectedEvents([]);
    }
  };

  const openCreate = () => {
    setEditingEvent(null);
    setForm({
      title: '',
      description: '',
      price: 0,
      ticketsAvailable: 0,
      startDate: '',
      endDate: '',
      location: '',
      category: '',
      organizer: '',
      image: ''
    });
    setShowAddModal(true);
  };

  const saveEvent = () => {
    if (editingEvent) {
      setEvents(prev => prev.map(event => 
        event.id === editingEvent.id 
          ? { ...event, ...form }
          : event
      ));
    } else {
      const newEvent: Event = {
        id: Date.now().toString(),
        ...form,
        ticketsSold: 0,
        status: 'active'
      };
      setEvents(prev => [...prev, newEvent]);
    }
    setShowAddModal(false);
  };

  const openDetail = (event: Event) => {
    setSelectedEvent(event);
    setShowDetailModal(true);
  };

  const openEditEvent = (event: Event) => {
    setEditingEvent(event);
    setForm({
      title: event.title,
      description: event.description,
      price: event.price,
      ticketsAvailable: event.ticketsAvailable,
      startDate: event.startDate,
      endDate: event.endDate,
      location: event.location,
      category: event.category,
      organizer: event.organizer,
      image: event.image || ''
    });
    setShowAddModal(true);
  };

  const deleteEvent = (id: string) => {
    if (window.confirm(t('event.deleteConfirm'))) {
      setEvents(prev => prev.filter(event => event.id !== id));
    }
  };

  const getEventStatus = (event: Event) => {
    // If status is explicitly set to cancelled, return ended (for red color)
    if (event.status === 'cancelled') return 'ended';
    
    // If status is explicitly set to active, return active (for green color)
    if (event.status === 'active') return 'active';
    
    // If status is explicitly set to inactive, return upcoming
    if (event.status === 'inactive') return 'upcoming';
    
    // Otherwise, calculate based on dates
    const startDate = new Date(event.startDate);
    const endDate = new Date(event.endDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (endDate < today) return 'ended';
    if (startDate <= today && endDate >= today) return 'active';
    if (startDate > today) return 'upcoming';
    return 'upcoming';
  };

  const getEventStatusText = (event: Event) => {
    // If status is explicitly set to active, return translated text
    if (event.status === 'active') return t('event.eventActive');
    
    // If status is explicitly set to cancelled, return translated text
    if (event.status === 'cancelled') return t('event.eventCancelled');
    
    // Otherwise, use the calculated status
    const status = getEventStatus(event);
    switch (status) {
      case 'ended': return t('event.eventEnded');
      case 'active': return t('event.eventActive');
      case 'upcoming': return t('event.eventUpcoming');
      default: return t('event.eventActive');
    }
  };

  const getEventStatusMessage = (event: Event) => {
    const status = getEventStatus(event);
    switch (status) {
      case 'ended': return t('event.eventEndedMessage');
      case 'active': return t('event.eventActiveMessage');
      case 'upcoming': return t('event.eventUpcomingMessage');
      default: return t('event.eventActiveMessage');
    }
  };


  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(price);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setForm({ ...form, image: e.target?.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const getCategoryBadge = (categoryId: string) => {
    const category = categories.find(cat => cat.id === categoryId);
    return {
      icon: category?.icon || '🎪',
      text: category?.name || t('event.categoryOther'),
      color: category?.color || '#6B7280'
    };
  };

  return (
    <div className={`event-management ${isDarkMode ? 'dark-theme' : ''}`}>
      <AdminPageHeader 
        title={t('event.management')}
        rightContent={
          <button className="btn btn-primary" onClick={openCreate}>
            <span className="btn-icon">🎪</span>
            <span>{t('event.createEvent')}</span>
          </button>
        }
      />

      <div className="filters-section">
        <div className="search-box">
          <input
            type="text"
            placeholder={t('event.searchPlaceholder')}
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
            <option value="all">{t('event.allCategories')}</option>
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
            <option value="all">{t('event.allStatuses')}</option>
            <option value="active">{t('event.statusActive')}</option>
            <option value="cancelled">{t('event.statusCancelled')}</option>
          </select>
        </div>
      </div>

       <div className="actions-bar">
         <div className="selection-info">
           {t('event.selectToAction')}
         </div>
         <div className="bulk-actions">
           <button 
             className="btn btn-danger"
             onClick={deleteSelected}
             disabled={selectedEvents.length === 0}
           >
             <span className="btn-icon">🗑️</span>
             <span>{t('event.deleteSelected')}</span>
           </button>
         </div>
       </div>

      <div className="events-grid">
        {filteredEvents.length > 0 ? (
          filteredEvents.map(event => {
            const categoryBadge = getCategoryBadge(event.category);
            const soldPercentage = Math.round((event.ticketsSold / event.ticketsAvailable) * 100);
            
            return (
              <div key={event.id} className="event-card" onClick={() => openDetail(event)}>
                <div className="card-header">
                  <div className="card-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedEvents.includes(event.id)}
                      onChange={() => handleSelectEvent(event.id)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  <div className="card-actions">
                    <button 
                      className="btn btn-sm btn-primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditEvent(event);
                      }}
                    >
                      <span className="btn-icon">✏️</span>
                    </button>
                    <button 
                      className="btn btn-sm btn-danger"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteEvent(event.id);
                      }}
                    >
                      <span className="btn-icon">🗑️</span>
                    </button>
                  </div>
                </div>
                
                <div className="card-image">
                  {event.image ? (
                    <img 
                      src={event.image} 
                      alt={event.title}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        const placeholder = target.nextElementSibling as HTMLElement;
                        if (placeholder) {
                          placeholder.style.display = 'flex';
                        }
                      }}
                    />
                  ) : null}
                  <div 
                    className="image-placeholder"
                    style={{ display: event.image ? 'none' : 'flex' }}
                  >
                    <span className="placeholder-icon">🎪</span>
                  </div>
                </div>
                
                <div className="card-content">
                  <div className="card-badges">
                    <span 
                      className="category-badge"
                      style={{ backgroundColor: categoryBadge.color }}
                    >
                      {categoryBadge.icon} {categoryBadge.text}
                    </span>
                    <span className={`status-badge ${getEventStatus(event)}`}>
                      {getEventStatusText(event)}
                    </span>
                  </div>
                  
                  <h3 
                    className="event-title"
                    style={{
                      color: isDarkMode ? '#ffffff' : undefined,
                      fontWeight: 700,
                      textShadow: isDarkMode ? '0 1px 2px rgba(0, 0, 0, 0.3)' : undefined,
                      opacity: isDarkMode ? 1 : undefined,
                      visibility: isDarkMode ? 'visible' : undefined,
                      display: 'block'
                    }}
                    data-dark-mode={isDarkMode}
                  >
                    {event.title}
                  </h3>
                  <p className="event-description">{event.description}</p>

                  <div className="event-details">
                    <div className="detail-item">
                      <span className="detail-icon">📅</span>
                      <span className="detail-text">{new Date(event.startDate).toLocaleDateString('vi-VN')} - {new Date(event.endDate).toLocaleDateString('vi-VN')}</span>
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
                      <span className="price-label">{t('event.priceLabel')}</span>
                      <span className="price-value">{formatPrice(event.price)}</span>
                    </div>
                    <div className="tickets-info">
                      <span className="tickets-label">{t('event.ticketsLabel')}</span>
                      <span className="tickets-count">{event.ticketsSold} / {event.ticketsAvailable}</span>
                    </div>
                  </div>
                  
                  <div className="tickets-progress">
                    <div className="progress-bar">
                      <div 
                        className="progress-fill" 
                        style={{ width: `${soldPercentage}%` }}
                      ></div>
                    </div>
                    <span className="progress-text">{soldPercentage}%</span>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="empty-state">
            <div className="empty-icon">🎪</div>
            <h3>{t('event.noEventsFound')}</h3>
            <p>{t('event.tryDifferentFilter')}</p>
          </div>
        )}
      </div>

      {showAddModal && (
        <div className="modal-overlay event-modal-overlay">
          <div className="modal event-modal">
            <div className="modal-header event-modal-header">
              <div className="modal-title-section">
                <div className="modal-icon">🎪</div>
                <div className="modal-title-content">
                  <h3>{editingEvent ? t('event.updateEvent') : t('event.createNewEvent')}</h3>
                  <p>{editingEvent ? t('event.updateEventSubtitle') : t('event.createEventSubtitle')}</p>
                </div>
              </div>
              <button className="close-btn" onClick={() => setShowAddModal(false)}>
                <span className="close-icon">✖</span>
              </button>
            </div>
            
            <div className="modal-body event-modal-body">
              <div className="form-section">
                <div className="form-group">
                  <label className="form-label">
                    <span className="label-icon">📝</span>
                    {t('event.eventTitle')}
                  </label>
                  <div className="input-wrapper">
                    <input 
                      className="form-input" 
                      placeholder={t('event.enterTitleAndDescription')}
                      value={form.title} 
                      onChange={e => setForm({ ...form, title: e.target.value })} 
                    />
                    <div className="input-focus-line"></div>
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    <span className="label-icon">📄</span>
                    {t('event.description')}
                  </label>
                  <div className="input-wrapper">
                    <textarea 
                      className="form-textarea" 
                      placeholder={t('event.enterDescription')}
                      value={form.description} 
                      onChange={e => setForm({ ...form, description: e.target.value })} 
                      rows={4}
                    />
                    <div className="input-focus-line"></div>
                  </div>
                </div>
                
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">
                      <span className="label-icon">💰</span>
                      {t('event.price')}
                    </label>
                    <div className="input-wrapper">
                      <input 
                        type="number" 
                        className="form-input" 
                        placeholder="0"
                        value={form.price} 
                        onChange={e => setForm({ ...form, price: parseInt(e.target.value) || 0 })} 
                      />
                      <div className="input-focus-line"></div>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      <span className="label-icon">🎫</span>
                      {t('event.ticketsAvailable')}
                    </label>
                    <div className="input-wrapper">
                      <input 
                        type="number" 
                        className="form-input" 
                        placeholder="0"
                        value={form.ticketsAvailable} 
                        onChange={e => setForm({ ...form, ticketsAvailable: parseInt(e.target.value) || 0 })} 
                      />
                      <div className="input-focus-line"></div>
                    </div>
                  </div>
                </div>
                
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">
                      <span className="label-icon">📅</span>
                      {t('event.startDate')}
                    </label>
                    <div className="input-wrapper">
                      <input 
                        type="date" 
                        className="form-input" 
                        value={form.startDate} 
                        onChange={e => setForm({ ...form, startDate: e.target.value })} 
                      />
                      <div className="input-focus-line"></div>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      <span className="label-icon">🏁</span>
                      {t('event.endDate')}
                    </label>
                    <div className="input-wrapper">
                      <input 
                        type="date" 
                        className="form-input" 
                        value={form.endDate} 
                        onChange={e => setForm({ ...form, endDate: e.target.value })} 
                      />
                      <div className="input-focus-line"></div>
                    </div>
                  </div>
                </div>
                <div className="form-group">
                    <label className="form-label">
                      <span className="label-icon">📍</span>
                      {t('event.location')}
                    </label>
                    <div className="input-wrapper">
                      <input 
                        className="form-input" 
                        placeholder={t('event.enterLocation')}
                        value={form.location} 
                        onChange={e => setForm({ ...form, location: e.target.value })} 
                      />
                      <div className="input-focus-line"></div>
                    </div>
                  </div>
                
              <div className="form-row">
                <div className="form-group">
                    <label className="form-label">
                      <span className="label-icon">🏷️</span>
                      {t('event.eventType')}
                    </label>
                    <div className="select-wrapper">
                      <select 
                        className="form-select" 
                        value={form.category} 
                        onChange={e => setForm({ ...form, category: e.target.value })}
                      >
                        <option value="">{t('event.allCategories')}</option>
                    {categories.filter(cat => cat.isActive).map(category => (
                      <option key={category.id} value={category.id}>
                        {category.icon} {category.name}
                      </option>
                    ))}
                  </select>
                      <div className="select-arrow">▼</div>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      <span className="label-icon">👤</span>
                      {t('event.organizer')}
                    </label>
                    <div className="input-wrapper">
                      <input 
                        className="form-input" 
                        placeholder={t('event.enterOrganizer')}
                        value={form.organizer} 
                        onChange={e => setForm({ ...form, organizer: e.target.value })} 
                      />
                      <div className="input-focus-line"></div>
                    </div>
                  </div>
                </div>
                
                {editingEvent && (
                  <div className="form-group">
                    <label className="form-label">
                      <span className="label-icon">⚙️</span>
                      {t('event.eventStatus')}
                    </label>
                    <div className="select-wrapper">
                      <select 
                        className="form-select" 
                        value={editingEvent.status} 
                        onChange={e => {
                          const updatedEvent = { ...editingEvent, status: e.target.value as 'active' | 'inactive' | 'cancelled' };
                          setEditingEvent(updatedEvent);
                          setEvents(prev => prev.map(event => 
                            event.id === editingEvent.id ? updatedEvent : event
                          ));
                        }}
                      >
                        <option value="active">{t('event.statusActive')}</option>
                        <option value="cancelled">{t('event.statusCancelled')}</option>
                      </select>
                      <div className="select-arrow">▼</div>
                    </div>
                  </div>
                )}
                
                <div className="form-group">
                  <label className="form-label">
                    <span className="label-icon">🖼️</span>
                    {t('event.eventImage')}
                  </label>
                  <div className="file-upload-wrapper">
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleImageUpload} 
                      className="file-input"
                    />
                    <div className="file-upload-display">
                      {form.image ? (
                        <div className="image-preview">
                          <img src={form.image} alt="Preview" />
                        </div>
                      ) : (
                        <div className="file-upload-placeholder">
                          <span className="file-icon">📁</span>
                          <span className="file-text">{t('event.noFileSelected')}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="modal-footer event-modal-footer">
              <div className="footer-actions">
                <button className="btn btn-cancel" onClick={() => setShowAddModal(false)}>
                  <span className="btn-icon">❌</span>
                  {t('event.cancel')}
                </button>
                <button className="btn btn-save" onClick={saveEvent}>
                  <span className="btn-icon">💾</span>
                  {editingEvent ? t('event.save') : t('event.create')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showDetailModal && selectedEvent && (
        <div className="modal-overlay event-detail-overlay">
          <div className="modal event-detail-modal">
            <div className="modal-header event-detail-header">
              <div className="header-content">
                <h3>{t('event.eventDetail')}</h3>
                <p>{selectedEvent.title}</p>
              </div>
              <button className="close" onClick={() => setShowDetailModal(false)}>✖</button>
            </div>
            
            <div className="modal-body event-detail-body">
              <div className="event-detail-content">
                <div className="detail-section">
                  <div className="detail-image">
                    {selectedEvent.image ? (
                      <img src={selectedEvent.image} alt={selectedEvent.title} />
                    ) : (
                      <div className="image-placeholder">
                        <span className="placeholder-icon">🎪</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="detail-info">
                    <div className="info-row">
                      <span 
                        className="info-label"
                        style={{ color: isDarkMode ? '#d1d5db' : undefined }}
                      >
                        {t('event.eventStatus')}:
                      </span>
                      <span className={`status-badge ${getEventStatus(selectedEvent)}`}>
                        {getEventStatusText(selectedEvent)}
                      </span>
                    </div>
                    
                    <div className="info-row">
                      <span 
                        className="info-label"
                        style={{ color: isDarkMode ? '#d1d5db' : undefined }}
                      >
                        {t('event.startDate')}:
                      </span>
                      <span 
                        className="info-value"
                        style={{ color: isDarkMode ? '#ffffff' : undefined }}
                      >
                        {new Date(selectedEvent.startDate).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                    
                    <div className="info-row">
                      <span 
                        className="info-label"
                        style={{ color: isDarkMode ? '#d1d5db' : undefined }}
                      >
                        {t('event.endDate')}:
                      </span>
                      <span 
                        className="info-value"
                        style={{ color: isDarkMode ? '#ffffff' : undefined }}
                      >
                        {new Date(selectedEvent.endDate).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                    
                    <div className="info-row">
                      <span 
                        className="info-label"
                        style={{ color: isDarkMode ? '#d1d5db' : undefined }}
                      >
                        {t('event.eventLocation')}:
                      </span>
                      <span 
                        className="info-value"
                        style={{ color: isDarkMode ? '#ffffff' : undefined }}
                      >
                        {selectedEvent.location}
                      </span>
                    </div>
                    
                    <div className="info-row">
                      <span 
                        className="info-label"
                        style={{ color: isDarkMode ? '#d1d5db' : undefined }}
                      >
                        {t('event.eventOrganizer')}:
                      </span>
                      <span 
                        className="info-value"
                        style={{ color: isDarkMode ? '#ffffff' : undefined }}
                      >
                        {selectedEvent.organizer}
                      </span>
                    </div>
                    
                    <div className="info-row">
                      <span 
                        className="info-label"
                        style={{ color: isDarkMode ? '#d1d5db' : undefined }}
                      >
                        {t('event.eventPrice')}:
                      </span>
                      <span 
                        className="info-value price-value"
                        style={{ color: isDarkMode ? '#ffffff' : undefined }}
                      >
                        {formatPrice(selectedEvent.price)}
                      </span>
                    </div>
                    
                    <div className="info-row">
                      <span 
                        className="info-label"
                        style={{ color: isDarkMode ? '#d1d5db' : undefined }}
                      >
                        {t('event.eventTickets')}:
                      </span>
                      <span 
                        className="info-value"
                        style={{ color: isDarkMode ? '#ffffff' : undefined }}
                      >
                        {selectedEvent.ticketsSold} / {selectedEvent.ticketsAvailable} {t('event.ticketsLabel')}
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="detail-description">
                  <h4 style={{ color: isDarkMode ? '#ffffff' : undefined }}>
                    Mô tả sự kiện
                  </h4>
                  <p style={{ color: isDarkMode ? '#d1d5db' : undefined }}>
                    {selectedEvent.description}
                  </p>
                </div>
                
                <div className="detail-message">
                  <div className={`status-message ${getEventStatus(selectedEvent)}`}>
                    <span className="message-icon">
                      {getEventStatus(selectedEvent) === 'ended' ? '🏁' : 
                       getEventStatus(selectedEvent) === 'active' ? '🎉' :
                       getEventStatus(selectedEvent) === 'upcoming' ? '⏰' : '❌'}
                    </span>
                    <span 
                      className="message-text"
                      style={{ color: isDarkMode ? '#ffffff' : undefined }}
                    >
                      {getEventStatusMessage(selectedEvent)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="modal-footer event-detail-footer">
              <div className="footer-actions">
                <button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>
                  <span className="btn-icon">❌</span>
                  {t('event.cancel')}
                </button>
                <button className="btn btn-primary" onClick={() => { setShowDetailModal(false); openEditEvent(selectedEvent); }}>
                  <span className="btn-icon">✏️</span>
                  {t('event.editEvent')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Button - Manage Event Types */}
      <div className="floating-action-button">
        <button 
          className="btn btn-secondary manage-types-btn"
          onClick={() => setShowCategoryManager(true)}
          title={t('event.manageEventTypes')}
        >
          <span className="btn-icon">🏷️</span>
          <span className="btn-text">{t('event.manageEventTypes')}</span>
        </button>
      </div>

      {showCategoryManager && (
        <div className="modal-overlay">
          <div className="category-modal">
            <div className="modal-header">
              <h3>{t('event.manageEventTypes')}</h3>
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