import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { Calendar as CalendarIcon, Calendar, Clock, MapPin, Edit, Trash2, Eye, Settings, X, AlertTriangle } from "lucide-react";
import { FiMoon, FiSun } from "react-icons/fi";
import EventCalendar from "./components/EventCalendar";
import CreateEventForm from "../../event/CreateEventForm";
import "./MyEventsPage.scss";

// Type assertion for React 19 compatibility
const IconMoon = FiMoon as React.ComponentType<{ className?: string }>;
const IconSun = FiSun as React.ComponentType<{ className?: string }>;
const IconCalendar = CalendarIcon as React.ComponentType<{ className?: string; size?: number }>;

interface Event {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  image: string;
  status: "upcoming" | "past" | "pending" | "draft";
  category: string;
  description: string;
  price: number;
  attendees: number;
  updatedAt?: string; // Optional: timestamp when event was last updated
}

const MyEventsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [statusFilter, setStatusFilter] = useState<string>("upcoming");
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    eventId: string | null;
    eventTitle: string;
    eventType: 'draft' | 'pending';
  }>({
    isOpen: false,
    eventId: null,
    eventTitle: '',
    eventType: 'draft',
  });
  const [editModal, setEditModal] = useState<{
    isOpen: boolean;
    eventId: string | null;
    isDraft: boolean;
  }>({
    isOpen: false,
    eventId: null,
    isDraft: false,
  });

  // Load events from localStorage on mount
  const loadEventsFromStorage = (): Event[] => {
    try {
      const stored = localStorage.getItem('myEvents');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (error) {
      console.error('Error loading events from localStorage:', error);
    }
    return [];
  };

  // Save events to localStorage
  const saveEventsToStorage = (events: Event[]) => {
    try {
      localStorage.setItem('myEvents', JSON.stringify(events));
    } catch (error) {
      console.error('Error saving events to localStorage:', error);
    }
  };

  // Mock data cho sự kiện - load from localStorage
  const [mockEvents, setMockEvents] = useState<Event[]>(() => {
    const loaded = loadEventsFromStorage();
    // Remove duplicate drafts (keep only the latest one per unique ID)
    const uniqueEvents = loaded.reduce((acc: Event[], event: Event) => {
      const existingIndex = acc.findIndex(e => e.id === event.id);
      if (existingIndex === -1) {
        acc.push(event);
      } else {
        // If duplicate found, keep the one with latest updatedAt or keep the first one
        acc[existingIndex] = event;
      }
      return acc;
    }, []);
    return uniqueEvents;
  });

  // Save to localStorage whenever mockEvents changes
  useEffect(() => {
    saveEventsToStorage(mockEvents);
  }, [mockEvents]);

  // Check for dark mode and sync with document
  useEffect(() => {
    const checkDarkMode = () => {
      const theme = document.documentElement.getAttribute('data-theme');
      const isDark = theme === 'dark';
      setIsDarkMode(isDark);
    };

    // Check initial theme
    checkDarkMode();

    // Listen for theme changes from other components
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });

    return () => observer.disconnect();
  }, []);

  // Reload events from localStorage when component mounts or when returning to page
  useEffect(() => {
    const reloadEvents = () => {
      const loaded = loadEventsFromStorage();
      // Remove duplicate drafts (keep only the latest one per unique ID)
      const uniqueEvents = loaded.reduce((acc: Event[], event: Event) => {
        const existingIndex = acc.findIndex(e => e.id === event.id);
        if (existingIndex === -1) {
          acc.push(event);
        } else {
          // If duplicate found, keep the one with latest updatedAt
          const existing = acc[existingIndex];
          const current = event;
          const currentUpdatedAt = (current as any).updatedAt;
          const existingUpdatedAt = (existing as any).updatedAt;
          if (currentUpdatedAt && existingUpdatedAt) {
            if (currentUpdatedAt > existingUpdatedAt) {
              acc[existingIndex] = current;
            }
          } else {
            acc[existingIndex] = current;
          }
        }
        return acc;
      }, []);
      setMockEvents(uniqueEvents);
    };

    // Reload on mount
    reloadEvents();

    // Reload when page becomes visible (user returns to tab)
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        reloadEvents();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Reload when window gains focus
    const handleFocus = () => {
      reloadEvents();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  // Check for new event from location state and status from query params
  useEffect(() => {
    // Set status filter from query params
    const statusParam = searchParams.get('status');
    if (statusParam && ['upcoming', 'past', 'pending', 'draft'].includes(statusParam)) {
      setStatusFilter(statusParam);
    }

    // Check for new event from location state
    const newEvent = (location.state as any)?.newEvent;
    if (newEvent) {
      // Add new event to the list
      setMockEvents(prev => {
        // Check if event already exists (avoid duplicates)
        const exists = prev.some(e => e.id === newEvent.id);
        if (exists) {
          return prev;
        }
        const updated = [newEvent, ...prev];
        // Save to localStorage immediately
        saveEventsToStorage(updated);
        return updated;
      });
      
      // Clear location state to avoid re-adding on refresh
      window.history.replaceState({}, document.title);
    }
  }, [location.state, searchParams]);

  // Reload events when status filter changes (to ensure fresh data)
  useEffect(() => {
    const loaded = loadEventsFromStorage();
    // Remove duplicate drafts
    const uniqueEvents = loaded.reduce((acc: Event[], event: Event) => {
      const existingIndex = acc.findIndex(e => e.id === event.id);
      if (existingIndex === -1) {
        acc.push(event);
      } else {
        const existing = acc[existingIndex];
        const current = event;
        const currentUpdatedAt = (current as any).updatedAt;
        const existingUpdatedAt = (existing as any).updatedAt;
        if (currentUpdatedAt && existingUpdatedAt) {
          if (currentUpdatedAt > existingUpdatedAt) {
            acc[existingIndex] = current;
          }
        } else {
          acc[existingIndex] = current;
        }
      }
      return acc;
    }, []);
    setMockEvents(uniqueEvents);
  }, [statusFilter]);

  const statusFilters = [
    { id: "upcoming", label: "Sắp tới" },
    { id: "past", label: "Đã kết thúc" },
    { id: "pending", label: "Chờ duyệt" },
    { id: "draft", label: "Nháp" },
  ];

  const getStatusLabel = (status: string) => {
    const filter = statusFilters.find((f) => f.id === status);
    return filter ? filter.label : status;
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "pending":
        return "status-badge-pending";
      case "past":
        return "status-badge-past";
      case "draft":
        return "status-badge-draft";
      default:
        return "";
    }
  };

  // Filter events based on status
  const filteredEvents = mockEvents.filter((event) => {
    // Ensure status matches exactly
    return event.status === statusFilter;
  }).sort((a, b) => {
    // Sort by updatedAt (newest first) if available
    const aUpdatedAt = (a as any).updatedAt;
    const bUpdatedAt = (b as any).updatedAt;
    if (aUpdatedAt && bUpdatedAt) {
      return new Date(bUpdatedAt).getTime() - new Date(aUpdatedAt).getTime();
    }
    return 0;
  });

  const hasEvents = filteredEvents.length > 0;

  const handleCreateEvent = () => {
    // Reload events before navigating to ensure fresh data
    setMockEvents(loadEventsFromStorage());
    navigate("/dashboard/events/create");
  };

  const handleViewEvent = (eventId: string) => {
    const event = mockEvents.find(e => e.id === eventId);
    if (event) {
      setSelectedEvent(event);
      setShowDetailsModal(true);
    }
  };

  const handleCloseDetailsModal = () => {
    setShowDetailsModal(false);
    setSelectedEvent(null);
  };

  const handleManageEvent = (eventId: string) => {
    const event = mockEvents.find(e => e.id === eventId);
    if (event?.status === 'draft') {
      // Open edit modal for draft
      setEditModal({
        isOpen: true,
        eventId: eventId,
        isDraft: true,
      });
    } else {
      navigate(`/dashboard/events/${eventId}/manage`);
    }
  };

  const handleEditPendingEvent = (eventId: string) => {
    // Open edit modal for pending event
    setEditModal({
      isOpen: true,
      eventId: eventId,
      isDraft: false,
    });
  };

  const handleCloseEditModal = () => {
    setEditModal({
      isOpen: false,
      eventId: null,
      isDraft: false,
    });
    // Reload events to get updated data
    setTimeout(() => {
      const loaded = loadEventsFromStorage();
      const uniqueEvents = loaded.reduce((acc: Event[], event: Event) => {
        const existingIndex = acc.findIndex(e => e.id === event.id);
        if (existingIndex === -1) {
          acc.push(event);
        } else {
          // Keep the latest version based on updatedAt
          const existing = acc[existingIndex];
          const current = event;
          const currentUpdatedAt = (current as any).updatedAt;
          const existingUpdatedAt = (existing as any).updatedAt;
          if (currentUpdatedAt && existingUpdatedAt) {
            if (currentUpdatedAt > existingUpdatedAt) {
              acc[existingIndex] = current;
            }
          } else {
            acc[existingIndex] = current;
          }
        }
        return acc;
      }, []);
      setMockEvents(uniqueEvents);
    }, 100);
  };

  const handleDeleteDraft = (eventId: string) => {
    const event = mockEvents.find(e => e.id === eventId);
    if (event) {
      setDeleteModal({
        isOpen: true,
        eventId: eventId,
        eventTitle: event.title,
        eventType: 'draft',
      });
    }
  };


  const handleDeletePendingEvent = (eventId: string) => {
    const event = mockEvents.find(e => e.id === eventId);
    if (event) {
      setDeleteModal({
        isOpen: true,
        eventId: eventId,
        eventTitle: event.title,
        eventType: 'pending',
      });
    }
  };

  const handleConfirmDelete = () => {
    if (deleteModal.eventId) {
      setMockEvents(prev => {
        const updated = prev.filter(e => e.id !== deleteModal.eventId);
        saveEventsToStorage(updated);
        return updated;
      });
      setDeleteModal({
        isOpen: false,
        eventId: null,
        eventTitle: '',
        eventType: 'draft',
      });
    }
  };

  const handleCancelDelete = () => {
    setDeleteModal({
      isOpen: false,
      eventId: null,
      eventTitle: '',
      eventType: 'draft',
    });
  };

  return (
    <div className="my-events-page">
      {/* Events Header Bar */}
      <div className="events-header-bar">
        {/* LEFT SIDE: Icon + Title + Subtitle */}
        <div className="header-left">
          <div className="header-icon-wrapper">
            <IconCalendar className="header-icon" size={24} />
          </div>
          <div className="header-text">
            <h1 className="page-title">Sự kiện của tôi</h1>
            <p className="page-description">
              Quản lý và theo dõi các sự kiện của bạn
            </p>
          </div>
        </div>

        {/* RIGHT SIDE: Action Buttons */}
        <div className="header-actions">
          <button 
            type="button" 
            className="header-action-btn"
            title={isDarkMode ? "Chế độ sáng" : "Chế độ tối"}
            onClick={() => {
              setIsDarkMode(!isDarkMode);
              document.documentElement.setAttribute('data-theme', !isDarkMode ? 'dark' : 'light');
            }}
          >
            {isDarkMode ? (
              <IconSun className="action-icon" />
            ) : (
              <IconMoon className="action-icon" />
            )}
          </button>
          <button 
            className="create-event-header-btn" 
            onClick={handleCreateEvent}
          >
            + Tạo sự kiện mới
          </button>
        </div>
      </div>

      {/* Status Filters */}
      <div className="status-filters">
        {statusFilters.map((filter) => (
          <button
            key={filter.id}
            className={`status-filter-btn ${statusFilter === filter.id ? "active" : ""}`}
            onClick={() => {
              setStatusFilter(filter.id);
              // Update URL query params
              const newSearchParams = new URLSearchParams(searchParams);
              newSearchParams.set('status', filter.id);
              setSearchParams(newSearchParams);
            }}
          >
            {filter.label}
          </button>
        ))}
      </div>


      {/* Calendar View for "Sắp tới" (upcoming) - Always show calendar grid */}
      {statusFilter === "upcoming" && (
        <div className="calendar-view-container">
          <EventCalendar
            events={filteredEvents}
            onEventClick={(event) => handleViewEvent(event.id)}
          />
        </div>
      )}

      {/* Events List for "Đã qua", "Chờ duyệt", "Nháp" - Design giống Vé của tôi */}
      {statusFilter !== "upcoming" && hasEvents && (
        <div className="events-list">
          {filteredEvents.map((event) => (
            <div key={event.id} className="event-card">
              {/* Event Card Header - Status Badge */}
              <div className="event-card-header">
                <div className={`event-status-badge status-${event.status}`}>
                  {getStatusLabel(event.status)}
                </div>
                <div className="event-id">Mã sự kiện: {event.id}</div>
              </div>

              {/* Event Card Body - Design giống Vé của tôi */}
              <div className="event-card-body">
                <div className="event-visual">
                  <div className="event-left">
                    <div className="event-content">
                      <h3 className="event-title-small">{event.title}</h3>
                      <div className="event-details-grid">
                        <div className="event-detail-item">
                          <div className="detail-label-wrapper">
                            <Calendar size={14} className="detail-icon" />
                            <span className="detail-label">Ngày</span>
                          </div>
                          <span className="detail-value">{event.date}</span>
                        </div>
                        <div className="event-detail-item">
                          <div className="detail-label-wrapper">
                            <Clock size={14} className="detail-icon" />
                            <span className="detail-label">Giờ</span>
                          </div>
                          <span className="detail-value">{event.time}</span>
                        </div>
                        <div className="event-detail-item full-width">
                          <div className="detail-label-wrapper">
                            <MapPin size={14} className="detail-icon" />
                            <span className="detail-label">Địa điểm</span>
                          </div>
                          <span className="detail-value location">{event.location}</span>
                        </div>
                      </div>
                      <div className="event-meta-info">
                        <div className="meta-row">
                          <span className="meta-label">Danh mục:</span>
                          <span className="meta-value category-badge">{event.category}</span>
                        </div>
                        {event.status !== "draft" && (
                          <>
                            <div className="meta-row">
                              <span className="meta-label">Người tham gia:</span>
                              <span className="meta-value">{event.attendees.toLocaleString("vi-VN")}</span>
                            </div>
                            <div className="meta-row">
                              <span className="meta-label">Giá vé:</span>
                              <span className="meta-value price">{event.price > 0 ? `${event.price.toLocaleString("vi-VN")} đ` : "Miễn phí"}</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="event-right">
                    <div className="event-image-stub">
                      {event.image ? (
                        <img src={event.image} alt={event.title} className="event-stub-image" />
                      ) : (
                        <div className="event-stub-placeholder">
                          <CalendarIcon size={32} />
                        </div>
                      )}
                      <div className="event-number">{event.id}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Event Card Footer - Action Buttons */}
              <div className="event-card-footer">
                {event.status === "draft" && (
                  <>
                    <button className="event-action-btn edit" onClick={() => handleManageEvent(event.id)}>
                      <Edit size={16} />
                      Chỉnh sửa
                    </button>
                    <button className="event-action-btn delete" onClick={() => handleDeleteDraft(event.id)}>
                      <Trash2 size={16} />
                      Xóa
                    </button>
                  </>
                )}
                {event.status === "pending" && (
                  <>
                    <button className="event-action-btn edit" onClick={() => handleEditPendingEvent(event.id)}>
                      <Edit size={16} />
                      Sửa
                    </button>
                    <button className="event-action-btn delete" onClick={() => handleDeletePendingEvent(event.id)}>
                      <Trash2 size={16} />
                      Xóa
                    </button>
                    <button className="event-action-btn view" onClick={() => handleViewEvent(event.id)}>
                      <Eye size={16} />
                      Xem chi tiết
                    </button>
                  </>
                )}
                {event.status === "past" && (
                  <>
                    <button className="event-action-btn manage" onClick={() => handleManageEvent(event.id)}>
                      <Settings size={16} />
                      Quản lý
                    </button>
                    <button className="event-action-btn view" onClick={() => handleViewEvent(event.id)}>
                      <Eye size={16} />
                      Xem chi tiết
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State for non-calendar views */}
      {statusFilter !== "upcoming" && !hasEvents && (
        <div className="empty-state">
          <div className="empty-state-illustration">
            <svg
              width="300"
              height="300"
              viewBox="0 0 300 300"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="eventGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#667eea" />
                  <stop offset="50%" stopColor="#764ba2" />
                  <stop offset="100%" stopColor="#f093fb" />
                </linearGradient>
                <filter id="glow">
                  <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>

              <circle cx="150" cy="150" r="150" fill="url(#eventGradient)" />
              
              <g transform="translate(150, 150)">
                <rect x="-40" y="-30" width="80" height="60" rx="8" fill="#FFFFFF" opacity="0.95" />
                <rect x="-40" y="-30" width="80" height="60" rx="8" fill="none" stroke="#667eea" strokeWidth="2" />
                
                <circle cx="-20" cy="-10" r="4" fill="#667eea" />
                <rect x="-10" y="-12" width="30" height="3" rx="1.5" fill="#764ba2" />
                <rect x="-10" y="-6" width="25" height="2" rx="1" fill="#c4b5fd" />
                <rect x="-10" y="-2" width="20" height="2" rx="1" fill="#c4b5fd" />
                
                <rect x="15" y="-12" width="18" height="18" rx="2" fill="#f3f4f6" />
                <rect x="17" y="-10" width="3" height="3" fill="#667eea" />
                <rect x="22" y="-10" width="2" height="2" fill="#764ba2" />
                <rect x="26" y="-10" width="3" height="3" fill="#667eea" />
                <rect x="17" y="-6" width="2" height="2" fill="#764ba2" />
                <rect x="21" y="-6" width="4" height="4" fill="#667eea" />
                <rect x="27" y="-6" width="2" height="2" fill="#764ba2" />
                <rect x="17" y="-2" width="3" height="3" fill="#667eea" />
                <rect x="22" y="-2" width="2" height="2" fill="#764ba2" />
                <rect x="26" y="-2" width="3" height="3" fill="#667eea" />
                <rect x="17" y="2" width="2" height="2" fill="#764ba2" />
                <rect x="21" y="2" width="4" height="4" fill="#667eea" />
                <rect x="27" y="2" width="2" height="2" fill="#764ba2" />
                <rect x="17" y="6" width="3" height="3" fill="#667eea" />
                <rect x="22" y="6" width="2" height="2" fill="#764ba2" />
                <rect x="26" y="6" width="3" height="3" fill="#667eea" />
              </g>
              
              <circle cx="80" cy="100" r="4" fill="#FFFFFF" opacity="0.6" />
              <circle cx="220" cy="90" r="3" fill="#FFFFFF" opacity="0.5" />
              <circle cx="90" cy="250" r="5" fill="#FFFFFF" opacity="0.4" />
              <circle cx="210" cy="260" r="3.5" fill="#FFFFFF" opacity="0.5" />
              <circle cx="260" cy="150" r="4" fill="#FFFFFF" opacity="0.45" />
            </svg>
          </div>
          <p className="empty-state-message">
            Bạn chưa có sự kiện nào
          </p>
          <button className="create-event-btn" onClick={handleCreateEvent}>
            Tạo sự kiện ngay
          </button>
        </div>
      )}

      {/* Event Details Modal */}
      {showDetailsModal && selectedEvent && (
        <div className="modal-overlay" onClick={handleCloseDetailsModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Chi tiết sự kiện</h2>
              <button className="modal-close-btn" onClick={handleCloseDetailsModal}>
                <X size={24} />
              </button>
            </div>
            <div className="modal-body">
              <div className="detail-section">
                <h3 className="detail-section-title">Thông tin sự kiện</h3>
                <div className="detail-info-grid">
                  <div className="detail-info-item">
                    <span className="detail-info-label">
                      <Calendar size={16} className="info-icon" />
                      Tên sự kiện:
                    </span>
                    <span className="detail-info-value">{selectedEvent.title}</span>
                  </div>
                  <div className="detail-info-item">
                    <span className="detail-info-label">
                      <Calendar size={16} className="info-icon" />
                      Ngày:
                    </span>
                    <span className="detail-info-value">{selectedEvent.date}</span>
                  </div>
                  <div className="detail-info-item">
                    <span className="detail-info-label">
                      <Clock size={16} className="info-icon" />
                      Giờ:
                    </span>
                    <span className="detail-info-value">{selectedEvent.time}</span>
                  </div>
                  <div className="detail-info-item">
                    <span className="detail-info-label">
                      <MapPin size={16} className="info-icon" />
                      Địa điểm:
                    </span>
                    <span className="detail-info-value">{selectedEvent.location || "Chưa có địa điểm"}</span>
                  </div>
                </div>
              </div>
              <div className="detail-section">
                <h3 className="detail-section-title">Thông tin chi tiết</h3>
                <div className="detail-info-grid">
                  <div className="detail-info-item">
                    <span className="detail-info-label">Mã sự kiện:</span>
                    <span className="detail-info-value event-code">{selectedEvent.id}</span>
                  </div>
                  <div className="detail-info-item">
                    <span className="detail-info-label">Danh mục:</span>
                    <span className="detail-info-value category-tag">{selectedEvent.category}</span>
                  </div>
                  <div className="detail-info-item">
                    <span className="detail-info-label">Trạng thái:</span>
                    <span className={`detail-info-value ${getStatusBadgeClass(selectedEvent.status)}`}>
                      {getStatusLabel(selectedEvent.status)}
                    </span>
                  </div>
                  {selectedEvent.status !== "draft" && (
                    <>
                      <div className="detail-info-item">
                        <span className="detail-info-label">Người tham gia:</span>
                        <span className="detail-info-value">{selectedEvent.attendees.toLocaleString("vi-VN")} người</span>
                      </div>
                      <div className="detail-info-item">
                        <span className="detail-info-label">Giá vé:</span>
                        <span className="detail-info-value price-highlight">
                          {selectedEvent.price > 0 ? `${selectedEvent.price.toLocaleString("vi-VN")} đ` : "Miễn phí"}
                        </span>
                      </div>
                    </>
                  )}
                  {selectedEvent.description && (
                    <div className="detail-info-item full-width">
                      <span className="detail-info-label">Mô tả:</span>
                      <span className="detail-info-value description-text">{selectedEvent.description}</span>
                    </div>
                  )}
                </div>
              </div>
              {selectedEvent.image && (
                <div className="detail-section image-section">
                  <h3 className="detail-section-title">Hình ảnh</h3>
                  <div className="event-image-display">
                    <img src={selectedEvent.image} alt={selectedEvent.title} className="event-detail-image" />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.isOpen && (
        <div 
          className="delete-modal-overlay"
          onClick={handleCancelDelete}
        >
          <div 
            className="delete-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="delete-modal-content">
              {/* Icon */}
              <div className="delete-modal-icon">
                <AlertTriangle size={48} />
              </div>
              
              {/* Title */}
              <h2 className="delete-modal-title">Xác nhận xóa</h2>
              
              {/* Message */}
              <p className="delete-modal-message">
                {deleteModal.eventType === 'draft' 
                  ? `Bạn có chắc chắn muốn xóa bản nháp "${deleteModal.eventTitle}" không?`
                  : `Bạn có chắc chắn muốn xóa sự kiện đang chờ duyệt "${deleteModal.eventTitle}" không?`
                }
              </p>
              <p className="delete-modal-warning">
                Hành động này không thể hoàn tác.
              </p>
              
              {/* Action Buttons */}
              <div className="delete-modal-actions">
                <button
                  type="button"
                  className="delete-modal-btn cancel-btn"
                  onClick={handleCancelDelete}
                >
                  Hủy
                </button>
                <button
                  type="button"
                  className="delete-modal-btn confirm-btn"
                  onClick={handleConfirmDelete}
                >
                  <Trash2 size={18} />
                  Xóa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Event Modal */}
      {editModal.isOpen && editModal.eventId && (
        <div className="edit-event-modal-overlay">
          <div className="edit-event-modal">
            <div className="edit-event-modal-header">
              <h2 className="edit-event-modal-title">
                Chỉnh sửa sự kiện
              </h2>
              <button
                type="button"
                className="edit-event-modal-close"
                onClick={handleCloseEditModal}
              >
                <X size={24} />
              </button>
            </div>
            <div className="edit-event-modal-content">
              <EditEventFormWrapper 
                eventId={editModal.eventId}
                isDraft={editModal.isDraft}
                onClose={handleCloseEditModal}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Wrapper component to handle editId/draftId for CreateEventForm
const EditEventFormWrapper: React.FC<{ eventId: string; isDraft: boolean; onClose: () => void }> = ({ eventId, isDraft, onClose }) => {
  const location = useLocation();
  const [key, setKey] = useState(0); // Force re-render when eventId changes
  
  useEffect(() => {
    console.log('EditEventFormWrapper - Setting params:', { eventId, isDraft });
    // Set editId or draftId in URL search params so CreateEventForm can load the event
    const searchParams = new URLSearchParams(window.location.search);
    if (isDraft) {
      searchParams.set('draftId', eventId);
      searchParams.delete('editId'); // Remove editId if exists
    } else {
      searchParams.set('editId', eventId);
      searchParams.delete('draftId'); // Remove draftId if exists
    }
    const newUrl = `${location.pathname}?${searchParams.toString()}`;
    window.history.replaceState({}, '', newUrl);
    console.log('Updated URL to:', newUrl);
    
    // Also set editingEventId directly for immediate access (only for pending events)
    if (!isDraft) {
      (window as any).editingEventId = eventId;
    } else {
      delete (window as any).editingEventId;
    }
    
    // Set callback for CreateEventForm to close modal after save
    (window as any).__editModalClose = onClose;
    
    // Force re-render to ensure form loads data
    setKey(prev => prev + 1);
    
    return () => {
      // Clean up on unmount
      const newSearchParams = new URLSearchParams(window.location.search);
      if (isDraft) {
        newSearchParams.delete('draftId');
      } else {
        newSearchParams.delete('editId');
      }
      window.history.replaceState({}, '', location.pathname);
      delete (window as any).__editModalClose;
      if (!isDraft) {
        delete (window as any).editingEventId;
      }
    };
  }, [eventId, isDraft, location.pathname, onClose]);

  return <CreateEventForm key={key} />;
};

export default MyEventsPage;
