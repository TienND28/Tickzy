import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { Trash2, AlertTriangle, X } from "lucide-react";
import CreateEventForm from "../../event/CreateEventForm";
import "./MyEventsPage.scss";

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
    { id: "past", label: "Đã qua" },
    { id: "pending", label: "Chờ duyệt" },
    { id: "draft", label: "Nháp" },
  ];

  const getStatusLabel = (status: string) => {
    const filter = statusFilters.find((f) => f.id === status);
    return filter ? filter.label : status;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "upcoming":
        return "#10b981"; // green
      case "past":
        return "#6b7280"; // gray
      case "pending":
        return "#f59e0b"; // orange
      case "draft":
        return "#8b5cf6"; // purple
      default:
        return "#667eea";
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
    navigate(`/event/${eventId}`);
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
      <div className="page-header">
        <h1 className="page-title">Sự kiện của tôi</h1>
        <button className="create-event-header-btn" onClick={handleCreateEvent}>
          + Tạo sự kiện mới
        </button>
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

      {/* Active Filter Indicator */}
      {hasEvents && (
        <div className="filter-indicator">
          <span className="status-dot" style={{ backgroundColor: getStatusColor(statusFilter) }}></span>
          <span className="filter-text">{getStatusLabel(statusFilter)}</span>
        </div>
      )}

      {/* Events List */}
      {hasEvents && (
        <div className="events-list">
          {filteredEvents.map((event) => (
            <div key={event.id} className="event-card">
              <div className="event-card-header">
                <div className="event-status">
                  <span className="status-dot" style={{ backgroundColor: getStatusColor(event.status) }}></span>
                  <span className="status-text">{getStatusLabel(event.status)}</span>
                </div>
                <div className="event-id">Mã sự kiện: {event.id}</div>
              </div>

              <div className="event-card-body">
                <div className="event-content">
                  <div className="event-image-container">
                    <img src={event.image} alt={event.title} className="event-image" />
                    <div className="event-category-badge">{event.category}</div>
                  </div>
                  <div className="event-details">
                    <h3 className="event-title">{event.title}</h3>
                    <p className="event-description">{event.description}</p>
                    <div className="event-info-grid">
                      <div className="event-info-item">
                        <span className="info-label">📅 Ngày</span>
                        <span className="info-value">{event.date}</span>
                      </div>
                      <div className="event-info-item">
                        <span className="info-label">🕐 Giờ</span>
                        <span className="info-value">{event.time}</span>
                      </div>
                      <div className="event-info-item full-width">
                        <span className="info-label">📍 Địa điểm</span>
                        <span className="info-value">{event.location}</span>
                      </div>
                      {event.status !== "draft" && (
                        <>
                          <div className="event-info-item">
                            <span className="info-label">👥 Người tham gia</span>
                            <span className="info-value">{event.attendees.toLocaleString("vi-VN")}</span>
                          </div>
                          <div className="event-info-item">
                            <span className="info-label">💰 Giá vé</span>
                            <span className="info-value price">
                              {event.price > 0 ? `${event.price.toLocaleString("vi-VN")} đ` : "Miễn phí"}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="event-card-footer">
                {event.status === "draft" && (
                  <>
                    <button className="event-action-btn edit" onClick={() => handleManageEvent(event.id)}>
                      Chỉnh sửa
                    </button>
                    <button className="event-action-btn delete" onClick={() => handleDeleteDraft(event.id)}>
                      Xóa
                    </button>
                  </>
                )}
                {event.status === "pending" && (
                  <>
                    <button className="event-action-btn edit" onClick={() => handleEditPendingEvent(event.id)}>
                      Sửa
                    </button>
                    <button className="event-action-btn delete" onClick={() => handleDeletePendingEvent(event.id)}>
                      Xóa
                    </button>
                    <button className="event-action-btn view" onClick={() => handleViewEvent(event.id)}>
                      Xem chi tiết
                    </button>
                  </>
                )}
                {(event.status === "upcoming" || event.status === "past") && (
                  <>
                    <button className="event-action-btn manage" onClick={() => handleManageEvent(event.id)}>
                      Quản lý
                    </button>
                    <button className="event-action-btn view" onClick={() => handleViewEvent(event.id)}>
                      Xem chi tiết
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!hasEvents && (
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
