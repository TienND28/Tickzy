import React, { useState, useEffect } from 'react';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import adminService, { AdminEvent, approveEvent, rejectEvent } from '../../../services/adminService';
import { deleteAdminEvent, getEventById } from '../../../services/eventService';
import { getAllEventTypes } from '../../../services/adminService';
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
  startTime?: string; // ISO string với đầy đủ ngày và giờ
  endTime?: string; // ISO string với đầy đủ ngày và giờ
  location: string;
  category: string; // Event type name
  eventTypeId?: string; // Event type ID for reference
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

const PAGE_SIZE = 9;

const EventManagement: React.FC = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [eventTypes, setEventTypes] = useState<any[]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [timelineStatusFilter, setTimelineStatusFilter] = useState<'all' | 'active' | 'upcoming' | 'ended'>('all');
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectingEventId, setRejectingEventId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processingApproval, setProcessingApproval] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [confirmConfig, setConfirmConfig] = useState<{
    title: string;
    message: string;
    onConfirm: () => void | Promise<void>;
    onCancel?: () => void;
    type?: 'danger' | 'warning' | 'info' | 'success';
  } | null>(null);
  const [showNotification, setShowNotification] = useState(false);
  const [notificationConfig, setNotificationConfig] = useState<{
    message: string;
    type: 'success' | 'error' | 'warning' | 'info';
    autoClose?: boolean;
    duration?: number;
  } | null>(null);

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

  // Hàm để enrich events với thông tin đầy đủ về venue và organizer
  const enrichEventsWithDetails = async (events: Event[]): Promise<Event[]> => {
    // Chỉ enrich các events cần thiết (venue là ObjectId hoặc organizer là Unknown)
    const eventsToEnrich = events.filter(event => 
      !event.location || 
      event.location.match(/^[0-9a-fA-F]{24}$/) || // ObjectId format
      event.organizer === 'Unknown'
    );

    if (eventsToEnrich.length === 0) {
      return events; // Không cần enrich
    }

    // Gọi API song song cho tất cả events cần enrich
    const enrichedPromises = eventsToEnrich.map(async (event) => {
      try {
        const fullEventData = await getEventById(event.id) as any;
        
        // Format location từ dữ liệu đầy đủ
        let location = '';
        if (fullEventData.customVenue) {
          const cv = fullEventData.customVenue;
          location = [cv.street, cv.ward, cv.district, cv.province].filter(Boolean).join(', ');
        } else if (fullEventData.venue) {
          if (typeof fullEventData.venue === 'object' && fullEventData.venue.name) {
            // Venue đã được populate đầy đủ
            const venueParts = [
              fullEventData.venue.name,
              fullEventData.venue.street,
              typeof fullEventData.venue.ward === 'object' ? fullEventData.venue.ward.name : fullEventData.venue.ward,
              typeof fullEventData.venue.district === 'object' ? fullEventData.venue.district.name : fullEventData.venue.district,
              typeof fullEventData.venue.province === 'object' ? fullEventData.venue.province.name : fullEventData.venue.province,
            ].filter(Boolean);
            location = venueParts.join(', ');
          } else if (typeof fullEventData.venue === 'string') {
            location = fullEventData.venue;
          }
        }
        
        // Format organizer name từ dữ liệu đầy đủ
        const organizerName = fullEventData.organizerId?.name || 
                             fullEventData.nameOrganization || 
                             'Unknown';
        
        return {
          ...event,
          location: location || event.location,
          organizer: organizerName,
        };
      } catch (error: any) {
        console.error(`Error enriching event ${event.id}:`, error);
        return event; // Trả về event gốc nếu lỗi
      }
    });

    const enrichedEvents = await Promise.all(enrichedPromises);
    
    // Cập nhật events với dữ liệu đã enrich
    const enrichedMap = new Map(enrichedEvents.map(e => [e.id, e]));
    return events.map(event => enrichedMap.get(event.id) || event);
  };

  // Load events from API
  useEffect(() => {
  const loadEvents = async () => {
      try {
        setLoading(true);
        
        // Map frontend status to backend status format
        // Frontend: 'active', 'cancelled', 'inactive'
        // Backend: 'approved', 'rejected', 'pending'
        let backendStatus: string | undefined = undefined;
        if (statusFilter !== 'all') {
          if (statusFilter === 'active') {
            backendStatus = 'approved';
          } else if (statusFilter === 'cancelled') {
            backendStatus = 'rejected';
          } else if (statusFilter === 'inactive') {
            backendStatus = 'pending';
          }
        }
        
        console.log('📤 [EventManagement] Loading events with filters:', {
          statusFilter,
          backendStatus,
          searchTerm,
        });
        
        // Try to get events from admin endpoint first
        // NOTE: Backend has a bug - filter uses "approval.status" but after $unwind, field is "status"
        // So when status filter is provided, it won't match anything
        // We'll try without status filter first if it fails
        let apiEvents: any[] = [];
        
        try {
          apiEvents = await adminService.getAllEvents({
            status: backendStatus,
          q: searchTerm || undefined,
          page: 1,
          limit: 100,
        });
          
          console.log('📥 [EventManagement] Received events from admin API:', {
            count: apiEvents.length,
            firstEvent: apiEvents.length > 0 ? apiEvents[0] : null,
          });
          
          // If no events and we have status filter, try without status filter
          // (backend filter bug: filter["approval.status"] doesn't match "status" after $unwind)
          if (apiEvents.length === 0 && backendStatus) {
            console.log('🔄 [EventManagement] No events with status filter, trying without status filter...');
            apiEvents = await adminService.getAllEvents({
              q: searchTerm || undefined,
              page: 1,
              limit: 100,
            });
            console.log('📥 [EventManagement] Received events without status filter:', {
              count: apiEvents.length,
            });
          }
        } catch (adminError) {
          console.error('❌ [EventManagement] Admin API error:', adminError);
        }
        
        // Fallback: If still no events from admin endpoint (may be due to missing EventApproval records),
        // try to get all events from public endpoint
        if (apiEvents.length === 0 && !searchTerm) {
          console.log('🔄 [EventManagement] No events from admin endpoint, trying fallback to /api/events...');
          try {
            const { getPublicEvents } = await import('../../../services/eventService');
            const allEvents = await getPublicEvents();
            console.log('📥 [EventManagement] Received events from fallback API:', {
              count: allEvents.length,
              firstEvent: allEvents.length > 0 ? allEvents[0] : null,
            });
            
            // Map public events to admin format (without approval status)
            apiEvents = allEvents.map((event: any) => ({
              event: event,
              status: event.isPublished ? 'approved' : 'pending',
              eventId: event._id || event.id,
            }));
            
            // Filter by status if needed (since we're using fallback)
            if (backendStatus) {
              apiEvents = apiEvents.filter((item: any) => item.status === backendStatus);
            }
          } catch (fallbackError) {
            console.error('❌ [EventManagement] Fallback API also failed:', fallbackError);
          }
        }
        
        if (apiEvents.length === 0) {
          console.warn('⚠️ [EventManagement] No events returned from API. Possible reasons:');
          console.warn('1. No EventApproval records in database');
          console.warn('2. Backend filter may be incorrect (filter["approval.status"] vs actual field "status")');
          console.warn('3. Events may have been created by admin (no approval needed, no EventApproval record)');
        }
        
        // Map API response to component Event interface
        // Note: Backend returns events with approval data from aggregation
        // Structure: { status, eventId, event: {...}, ... }
        const mappedEvents: Event[] = apiEvents.map((item: any) => {
          const event = item.event || item; // Backend wraps event in event object
          
          // Get price from ticketTypes array (first ticket type or minimum price)
          const ticketTypes = event.ticketTypes || [];
          const price = ticketTypes.length > 0 
            ? Math.min(...ticketTypes.map((t: any) => t.price || 0))
            : 0;
          
          // Calculate total tickets available
          const ticketsAvailable = ticketTypes.reduce((sum: number, t: any) => sum + (t.quantity || 0), 0);
          
          // Get location from customVenue or venue
          let location = '';
          if (event.customVenue) {
            const cv = event.customVenue;
            location = [cv.street, cv.ward, cv.district, cv.province].filter(Boolean).join(', ');
          } else if (event.venue?.name) {
            location = event.venue.name;
          } else if (typeof event.venue === 'string') {
            location = event.venue;
          }
          
          // Get event type info using helper function
          const { eventTypeId, category } = getEventTypeInfo(event);
          
          // Status comes directly from EventApproval (item.status, not item.approval.status)
          const approvalStatus = item.status || 'pending';
          const status = approvalStatus === 'approved' ? 'active' : 
                        approvalStatus === 'rejected' ? 'cancelled' : 'inactive';
          
          // Lưu thời gian đầy đủ (có cả giờ) và chỉ ngày
          const startTimeFull = event.startTime ? new Date(event.startTime).toISOString() : null;
          const endTimeFull = event.endTime ? new Date(event.endTime).toISOString() : null;
          
          return {
            id: event._id || event.id || item.eventId,
            title: event.name || event.title || event.draftTitle || 'Untitled Event',
            description: event.description || '',
            image: event.eventImage || event.coverImage || event.image || '',
            price: price,
            ticketsAvailable: ticketsAvailable,
            ticketsSold: event.ticketsSold || 0,
            startDate: startTimeFull ? startTimeFull.split('T')[0] : new Date().toISOString().split('T')[0],
            endDate: endTimeFull ? endTimeFull.split('T')[0] : new Date().toISOString().split('T')[0],
            startTime: startTimeFull || undefined,
            endTime: endTimeFull || undefined,
            location: location,
            category: category,
            eventTypeId: eventTypeId,
            status: status,
            organizer: event.organizer?.name || event.organizerName || 'Unknown',
          };
        });
        
        // Enrich events với thông tin đầy đủ về venue và organizer
        const enrichedEvents = await enrichEventsWithDetails(mappedEvents);
        setEvents(enrichedEvents);
      } catch (error: any) {
        console.error('❌ Error loading events from API:', error);
        console.error('❌ Error details:', {
          message: error.message,
          response: error.response?.data,
          status: error.response?.status,
          url: error.config?.url,
          baseURL: error.config?.baseURL
        });
        
        setEvents([]);
        
        // Xử lý các loại lỗi khác nhau
        let errorMessage = 'Không thể tải danh sách events từ server.';
        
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
            // Forbidden
            errorMessage = 'Bạn không có quyền truy cập trang này.';
          } else if (status === 404) {
            errorMessage = 'API endpoint không tồn tại. Vui lòng kiểm tra cấu hình backend.';
          } else if (status >= 500) {
            errorMessage = 'Lỗi server. Vui lòng thử lại sau.';
          } else if (backendMessage) {
            errorMessage = backendMessage;
          }
        } else if (error.request) {
          // Network error
          errorMessage = 'Không thể kết nối đến server. Vui lòng kiểm tra:\n' +
            '1. Backend có đang chạy không? (http://localhost:8000)\n' +
            '2. Kiểm tra kết nối mạng';
        } else {
          errorMessage = error.message || errorMessage;
        }
        
        showNotificationModal(errorMessage, 'error', false);
      } finally {
        setLoading(false);
      }
    };
    
    loadEvents();
  }, [searchTerm, statusFilter, categoryFilter]);

  // Load event types from API
  useEffect(() => {
    const loadEventTypes = async () => {
      try {
        // Load all event types (including inactive ones) so admin can see everything
        const types = await getAllEventTypes({ includeInactive: true });
        
        // Normalize event types: convert _id to id, ensure isActive field
        const normalizedTypes = types.map((type: any) => ({
          _id: type._id || type.id,
          id: type._id || type.id,
          name: type.name || '',
          description: type.description || '',
          isActive: type.isActive !== undefined ? type.isActive : true, // Default to true if not set
        }));
        
        setEventTypes(normalizedTypes);
        console.log('📥 [EventManagement] Loaded event types:', {
          count: normalizedTypes.length,
          types: normalizedTypes,
        });
      } catch (error) {
        console.error('❌ [EventManagement] Error loading event types:', error);
        // Fallback to empty array if API fails
        setEventTypes([]);
      }
    };
    loadEventTypes();
  }, []);

  // Helper function to get event type info from event data
  const getEventTypeInfo = (event: any): { eventTypeId?: string; category: string } => {
    let eventTypeId: string | undefined;
    let category: string = 'Chưa phân loại';
    
    if (event.eventType) {
      if (typeof event.eventType === 'object' && event.eventType._id) {
        // Populated eventType object
        eventTypeId = event.eventType._id.toString();
        category = event.eventType.name || category;
      } else if (typeof event.eventType === 'string') {
        // ObjectId string - need to find in eventTypes list
        eventTypeId = event.eventType;
        const foundEventType = eventTypes.find(et => 
          et.id === eventTypeId || et._id === eventTypeId
        );
        if (foundEventType) {
          category = foundEventType.name;
        }
      } else if (event.eventType._id) {
        // Another format
        eventTypeId = event.eventType._id.toString();
        category = event.eventType.name || category;
      }
    }
    
    return { eventTypeId, category };
  };

  const getEventStatus = (event: Event) => {
    // Nếu status là cancelled (từ chối), trả về ended
    if (event.status === 'cancelled') return 'ended';
    
    // Nếu status là inactive (chờ duyệt), trả về pending
    if (event.status === 'inactive') return 'pending';
    
    // Tính toán trạng thái dựa trên ngày và giờ chính xác
    // Logic:
    // - Thời gian kết thúc đã qua → "Đã kết thúc"
    // - Đang trong khoảng thời gian sự kiện (từ thời gian bắt đầu đến thời gian kết thúc) → "Đang diễn ra"
    // - Chưa tới thời gian bắt đầu → "Sắp diễn ra"
    
    const now = new Date();
    
    // Ưu tiên sử dụng startTime và endTime (có đầy đủ ngày và giờ) nếu có
    // Nếu không có thì fallback về startDate và endDate (chỉ có ngày)
    let startDateTime: Date;
    let endDateTime: Date;
    
    if (event.startTime) {
      startDateTime = new Date(event.startTime);
    } else if (event.startDate) {
      // Nếu chỉ có ngày, mặc định là 00:00:00 của ngày đó (UTC)
      const dateStr = String(event.startDate);
      startDateTime = new Date(dateStr + 'T00:00:00Z');
    } else {
      return 'upcoming'; // Không có thông tin thời gian
    }
    
    if (event.endTime) {
      endDateTime = new Date(event.endTime);
    } else if (event.endDate) {
      // Nếu chỉ có ngày, mặc định là 23:59:59 của ngày đó (UTC)
      const dateStr = String(event.endDate);
      endDateTime = new Date(dateStr + 'T23:59:59Z');
    } else {
      return 'upcoming'; // Không có thông tin thời gian
    }
    
    // Kiểm tra tính hợp lệ của date
    if (isNaN(startDateTime.getTime()) || isNaN(endDateTime.getTime())) {
      console.warn('Invalid date for event:', event.id, { startTime: event.startTime, endTime: event.endTime, startDate: event.startDate, endDate: event.endDate });
      return 'upcoming';
    }
    
    // So sánh với thời gian hiện tại (có cả ngày và giờ)
    // Thời gian kết thúc đã qua → "Đã kết thúc"
    if (endDateTime < now) return 'ended';
    
    // Đang trong khoảng thời gian sự kiện (từ thời gian bắt đầu đến thời gian kết thúc) → "Đang diễn ra"
    if (startDateTime <= now && endDateTime >= now) return 'active';
    
    // Thời gian bắt đầu chưa tới → "Sắp diễn ra"
    if (startDateTime > now) return 'upcoming';
    
    // Mặc định là "Sắp diễn ra"
    return 'upcoming';
  };

  const getEventStatusText = (event: Event) => {
    // If status is explicitly set to cancelled, return translated text
    if (event.status === 'cancelled') return 'Đã hủy';
    
    // If status is inactive (pending approval), return "Chờ duyệt"
    if (event.status === 'inactive') return 'Chờ duyệt';
    
    // Calculate based on dates only
    const status = getEventStatus(event);
    switch (status) {
      case 'ended': return 'Đã kết thúc';
      case 'active': return 'Đang diễn ra';
      case 'upcoming': return 'Sắp diễn ra';
      default: return 'Sắp diễn ra';
    }
  };

  const getEventStatusMessage = (event: Event) => {
    const status = getEventStatus(event);
    switch (status) {
      case 'ended': return 'Sự kiện này đã kết thúc';
      case 'active': return 'Sự kiện đang diễn ra';
      case 'upcoming': return 'Sự kiện sắp diễn ra';
      default: return 'Sự kiện đang diễn ra';
    }
  };

  const filteredEvents = events.filter(event => {
    const matchesSearch = event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         event.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Filter by category: categoryFilter is the eventType name (from dropdown)
    // event.category is also the name of the eventType (from line 217-219)
    const matchesCategory = categoryFilter === 'all' || event.category === categoryFilter;
    
    const matchesStatus = statusFilter === 'all' || event.status === statusFilter;
    
    // Nếu đang ở mục "Đã duyệt" (active), lọc thêm theo timeline status
    let matchesTimeline = true;
    if (statusFilter === 'active' && timelineStatusFilter !== 'all') {
      const eventTimelineStatus = getEventStatus(event);
      matchesTimeline = eventTimelineStatus === timelineStatusFilter;
      
      // Debug log để kiểm tra
      if (timelineStatusFilter === 'ended') {
        const now = new Date();
        const endTime = event.endTime ? new Date(event.endTime) : null;
        const endDate = event.endDate ? new Date(event.endDate + 'T23:59:59Z') : null;
        
        if (eventTimelineStatus === 'ended') {
          console.log('✅ Event ended found:', {
            id: event.id,
            title: event.title,
            endTime: event.endTime,
            endDate: event.endDate,
            endTimeParsed: endTime,
            endDateParsed: endDate,
            now: now,
            status: event.status,
            eventTimelineStatus
          });
        } else {
          console.log('❌ Event NOT ended (but should be?):', {
            id: event.id,
            title: event.title,
            endTime: event.endTime,
            endDate: event.endDate,
            endTimeParsed: endTime,
            endDateParsed: endDate,
            now: now,
            isEndTimePast: endTime ? endTime < now : false,
            isEndDatePast: endDate ? endDate < now : false,
            status: event.status,
            eventTimelineStatus
          });
        }
      }
    }
    
    return matchesSearch && matchesCategory && matchesStatus && matchesTimeline;
  });

  // Pagination for filtered events
  const totalFiltered = filteredEvents.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  const pageStart = totalFiltered === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const pageEnd = totalFiltered === 0 ? 0 : Math.min(totalFiltered, currentPage * PAGE_SIZE);
  const paginatedEvents = filteredEvents.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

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

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, categoryFilter, timelineStatusFilter]);



  const openDetail = async (event: Event) => {
    try {
      // Gọi API để lấy thông tin đầy đủ với venue và organizer đã được populate
      const fullEventData = await getEventById(event.id) as any;
      
      // Format location từ dữ liệu đầy đủ
      let location = '';
      if (fullEventData.customVenue) {
        const cv = fullEventData.customVenue;
        location = [cv.street, cv.ward, cv.district, cv.province].filter(Boolean).join(', ');
      } else if (fullEventData.venue) {
        if (typeof fullEventData.venue === 'object' && fullEventData.venue.name) {
          // Venue đã được populate đầy đủ
          const venueParts = [
            fullEventData.venue.name,
            fullEventData.venue.street,
            typeof fullEventData.venue.ward === 'object' ? fullEventData.venue.ward.name : fullEventData.venue.ward,
            typeof fullEventData.venue.district === 'object' ? fullEventData.venue.district.name : fullEventData.venue.district,
            typeof fullEventData.venue.province === 'object' ? fullEventData.venue.province.name : fullEventData.venue.province,
          ].filter(Boolean);
          location = venueParts.join(', ');
        } else if (typeof fullEventData.venue === 'string') {
          location = fullEventData.venue;
        }
      }
      
      // Format organizer name từ dữ liệu đầy đủ
      const organizerName = fullEventData.organizerId?.name || 
                           fullEventData.nameOrganization || 
                           'Unknown';
      
      // Cập nhật selectedEvent với thông tin đầy đủ
      setSelectedEvent({
        ...event,
        location: location || event.location,
        organizer: organizerName,
      });
      setShowDetailModal(true);
    } catch (error: any) {
      console.error('Error loading event details:', error);
      // Nếu lỗi, vẫn hiển thị với dữ liệu hiện có
      setSelectedEvent(event);
      setShowDetailModal(true);
    }
  };


  const showConfirmation = (config: {
    title: string;
    message: string;
    onConfirm: () => void | Promise<void>;
    onCancel?: () => void;
    type?: 'danger' | 'warning' | 'info' | 'success';
  }) => {
    setConfirmConfig(config);
    setShowConfirmModal(true);
  };

  const hideConfirmation = () => {
    setShowConfirmModal(false);
    setConfirmConfig(null);
  };

  const handleConfirm = async () => {
    if (confirmConfig?.onConfirm) {
      try {
        await confirmConfig.onConfirm();
      } catch (error) {
        console.error('Confirmation action failed:', error);
      }
    }
    hideConfirmation();
  };

  const showNotificationModal = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info', autoClose: boolean = true, duration: number = 3000) => {
    setNotificationConfig({ message, type, autoClose, duration });
    setShowNotification(true);
    
    if (autoClose) {
      setTimeout(() => {
        hideNotification();
      }, duration);
    }
  };

  const hideNotification = () => {
    setShowNotification(false);
    setNotificationConfig(null);
  };

  const deleteEvent = async (id: string) => {
    showConfirmation({
      title: 'Xác nhận xóa sự kiện',
      message: 'Bạn có chắc chắn muốn xóa sự kiện này? Hành động này không thể hoàn tác.',
      type: 'danger',
      onConfirm: async () => {
        try {
      console.log('📤 [EventManagement] Deleting event:', id);
      await deleteAdminEvent(id);
      console.log('✅ [EventManagement] Event deleted successfully');
      
      // Reload events list instead of just removing from local state
      const apiEvents = await adminService.getAllEvents({
        page: 1,
        limit: 100,
      });
      
      // Map API response to component Event interface
      const mappedEvents: Event[] = apiEvents.map((item: any) => {
        const event = item.event || item;
        const ticketTypes = event.ticketTypes || [];
        const price = ticketTypes.length > 0 
          ? Math.min(...ticketTypes.map((t: any) => t.price || 0))
          : 0;
        const ticketsAvailable = ticketTypes.reduce((sum: number, t: any) => sum + (t.quantity || 0), 0);
        
        let location = '';
        if (event.customVenue) {
          const cv = event.customVenue;
          location = [cv.street, cv.ward, cv.district, cv.province].filter(Boolean).join(', ');
        } else if (event.venue?.name) {
          location = event.venue.name;
        } else if (typeof event.venue === 'string') {
          location = event.venue;
        }
        
        // Get event type info using helper function
        const { eventTypeId, category } = getEventTypeInfo(event);
        
        const approvalStatus = item.status || 'pending';
        const status = approvalStatus === 'approved' ? 'active' : 
                      approvalStatus === 'rejected' ? 'cancelled' : 'inactive';
        
        // Lưu thời gian đầy đủ (có cả giờ) và chỉ ngày
        const startTimeFull = event.startTime ? new Date(event.startTime).toISOString() : null;
        const endTimeFull = event.endTime ? new Date(event.endTime).toISOString() : null;
        
        return {
          id: event._id || event.id || item.eventId,
          title: event.name || event.title || event.draftTitle || 'Untitled Event',
          description: event.description || '',
          image: event.eventImage || event.coverImage || event.image || '',
          price: price,
          ticketsAvailable: ticketsAvailable,
          ticketsSold: event.ticketsSold || 0,
          startDate: startTimeFull ? startTimeFull.split('T')[0] : new Date().toISOString().split('T')[0],
          endDate: endTimeFull ? endTimeFull.split('T')[0] : new Date().toISOString().split('T')[0],
          startTime: startTimeFull || undefined,
          endTime: endTimeFull || undefined,
          location: location,
          category: category,
          eventTypeId: eventTypeId,
          status: status,
          organizer: event.organizer?.name || event.organizerName || 'Unknown',
        };
      });
      
      // Enrich events với thông tin đầy đủ về venue và organizer
      const enrichedEvents = await enrichEventsWithDetails(mappedEvents);
      setEvents(enrichedEvents);
      showNotificationModal('Xóa sự kiện thành công!', 'success');
        } catch (error: any) {
          console.error('❌ [EventManagement] Error deleting event:', error);
          const errorMessage = error.response?.data?.message || 
                              error.response?.data?.error?.details?.[0] ||
                              error.message || 
                              'Không thể xóa sự kiện. Vui lòng thử lại.';
          showNotificationModal(errorMessage, 'error');
        }
      }
    });
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(price);
  };


  const getCategoryBadge = (categoryName: string) => {
    // Find eventType by name (since event.category is the name)
    const eventType = eventTypes.find(et => et.name === categoryName);
    return {
      icon: '🎪', // Default icon, can be enhanced later if eventType has icon field
      text: eventType?.name || categoryName || 'Khác',
      color: '#6B7280' // Default color, can be enhanced later if eventType has color field
    };
  };

  const handleApproveEvent = async (eventId: string) => {
    showConfirmation({
      title: 'Xác nhận duyệt sự kiện',
      message: 'Bạn có chắc chắn muốn duyệt sự kiện này? Sự kiện sẽ được hiển thị công khai sau khi được duyệt.',
      type: 'success',
      onConfirm: async () => {
        try {
      setProcessingApproval(eventId);
      
      // Try to approve the event
      let approvalSucceeded = false;
      try {
        await approveEvent(eventId);
        approvalSucceeded = true;
      } catch (error: any) {
        // Check if the error is just a warning message but approval actually succeeded
        // Sometimes backend returns error message even when approval succeeds
        const errorMessage = error.message || error.response?.data?.message || '';
        
        // If error message contains "pending approval" but status code is 200, it might have succeeded
        if (error.response?.status === 200 || error.response?.status === 201) {
          approvalSucceeded = true;
        } else {
          // Check if event is now approved by fetching it
          try {
            const allEvents = await adminService.getAllEvents({ page: 1, limit: 1000 });
            const approvedEvent = allEvents.find((item: any) => {
              const event = item.event || item;
              const eventIdFromItem = event._id || event.id || item.eventId;
              return eventIdFromItem === eventId && (item.status === 'approved' || event.isPublished);
            });
            
            if (approvedEvent) {
              approvalSucceeded = true;
            } else {
              throw error;
            }
          } catch {
            throw error;
          }
        }
      }
      
      if (approvalSucceeded) {
        // Show success message
        showNotificationModal('Sự kiện đã được duyệt thành công!', 'success');
        
        // Switch to "Đã duyệt" filter to show the approved event
        setStatusFilter('active');
        setTimelineStatusFilter('all');
        
        // Reload events with approved status
        const apiEvents = await adminService.getAllEvents({
          status: 'approved',
          q: searchTerm || undefined,
          page: 1,
          limit: 100,
        });
        
        const mappedEvents: Event[] = apiEvents.map((item: any) => {
          const event = item.event || item;
          const ticketTypes = event.ticketTypes || [];
          const price = ticketTypes.length > 0 
            ? Math.min(...ticketTypes.map((t: any) => t.price || 0))
            : 0;
          const ticketsAvailable = ticketTypes.reduce((sum: number, t: any) => sum + (t.quantity || 0), 0);
          
          let location = '';
          if (event.customVenue) {
            const cv = event.customVenue;
            location = [cv.street, cv.ward, cv.district, cv.province].filter(Boolean).join(', ');
          } else if (event.venue?.name) {
            location = event.venue.name;
          } else if (typeof event.venue === 'string') {
            location = event.venue;
          }
          
          // Get event type info using helper function
          const { eventTypeId, category } = getEventTypeInfo(event);
          
          const approvalStatus = item.status || 'pending';
          const status = approvalStatus === 'approved' ? 'active' : 
                        approvalStatus === 'rejected' ? 'cancelled' : 'inactive';
          
          // Lưu thời gian đầy đủ (có cả giờ) và chỉ ngày
          const startTimeFull = event.startTime ? new Date(event.startTime).toISOString() : null;
          const endTimeFull = event.endTime ? new Date(event.endTime).toISOString() : null;
          
          return {
            id: event._id || event.id || item.eventId,
            title: event.name || event.title || event.draftTitle || 'Untitled Event',
            description: event.description || '',
            image: event.eventImage || event.coverImage || event.image || '',
            price: price,
            ticketsAvailable: ticketsAvailable,
            ticketsSold: event.ticketsSold || 0,
            startDate: startTimeFull ? startTimeFull.split('T')[0] : new Date().toISOString().split('T')[0],
            endDate: endTimeFull ? endTimeFull.split('T')[0] : new Date().toISOString().split('T')[0],
            startTime: startTimeFull || undefined,
            endTime: endTimeFull || undefined,
            location: location,
            category: category,
            eventTypeId: eventTypeId,
            status: status,
            organizer: event.organizer?.name || event.organizerName || 'Unknown',
          };
        });
        
        // Enrich events với thông tin đầy đủ về venue và organizer
        const enrichedEvents = await enrichEventsWithDetails(mappedEvents);
        setEvents(enrichedEvents);
      }
        } catch (error: any) {
          console.error('Error approving event:', error);
          const errorMessage = error.response?.data?.message || error.message || 'Không thể duyệt sự kiện. Vui lòng thử lại.';
          showNotificationModal(errorMessage, 'error');
        } finally {
          setProcessingApproval(null);
        }
      }
    });
  };

  const handleRejectEvent = (eventId: string) => {
    setRejectingEventId(eventId);
    setRejectReason('');
    setShowRejectModal(true);
  };

  const confirmRejectEvent = async () => {
    if (!rejectReason.trim()) {
      showNotificationModal('Vui lòng nhập lý do từ chối', 'warning');
      return;
    }

    if (!rejectingEventId) return;

    try {
      setProcessingApproval(rejectingEventId);
      await rejectEvent(rejectingEventId, rejectReason.trim());
      showNotificationModal('Sự kiện đã bị từ chối thành công!', 'success');
      setShowRejectModal(false);
      setRejectingEventId(null);
      setRejectReason('');
      
      // Reload events
      const apiEvents = await adminService.getAllEvents({
        status: statusFilter === 'inactive' ? 'pending' : 
                statusFilter === 'active' ? 'approved' : 
                statusFilter === 'cancelled' ? 'rejected' : undefined,
        q: searchTerm || undefined,
        page: 1,
        limit: 100,
      });
      
      const mappedEvents: Event[] = apiEvents.map((item: any) => {
        const event = item.event || item;
        const ticketTypes = event.ticketTypes || [];
        const price = ticketTypes.length > 0 
          ? Math.min(...ticketTypes.map((t: any) => t.price || 0))
          : 0;
        const ticketsAvailable = ticketTypes.reduce((sum: number, t: any) => sum + (t.quantity || 0), 0);
        
        let location = '';
        if (event.customVenue) {
          const cv = event.customVenue;
          location = [cv.street, cv.ward, cv.district, cv.province].filter(Boolean).join(', ');
        } else if (event.venue?.name) {
          location = event.venue.name;
        } else if (typeof event.venue === 'string') {
          location = event.venue;
        }
        
        // Get event type info using helper function
        const { eventTypeId, category } = getEventTypeInfo(event);
        
        const approvalStatus = item.status || 'pending';
        const status = approvalStatus === 'approved' ? 'active' : 
                      approvalStatus === 'rejected' ? 'cancelled' : 'inactive';
        
        // Lưu thời gian đầy đủ (có cả giờ) và chỉ ngày
        const startTimeFull = event.startTime ? new Date(event.startTime).toISOString() : null;
        const endTimeFull = event.endTime ? new Date(event.endTime).toISOString() : null;
        
        return {
          id: event._id || event.id || item.eventId,
          title: event.name || event.title || event.draftTitle || 'Untitled Event',
          description: event.description || '',
          image: event.eventImage || event.coverImage || event.image || '',
          price: price,
          ticketsAvailable: ticketsAvailable,
          ticketsSold: event.ticketsSold || 0,
          startDate: startTimeFull ? startTimeFull.split('T')[0] : new Date().toISOString().split('T')[0],
          endDate: endTimeFull ? endTimeFull.split('T')[0] : new Date().toISOString().split('T')[0],
          startTime: startTimeFull || undefined,
          endTime: endTimeFull || undefined,
          location: location,
          category: category,
          eventTypeId: eventTypeId,
          status: status,
          organizer: event.organizer?.name || event.organizerName || 'Unknown',
        };
      });
      
      // Enrich events với thông tin đầy đủ về venue và organizer
      const enrichedEvents = await enrichEventsWithDetails(mappedEvents);
      setEvents(enrichedEvents);
    } catch (error: any) {
      console.error('Error rejecting event:', error);
      showNotificationModal(error.message || 'Không thể từ chối sự kiện. Vui lòng thử lại.', 'error');
    } finally {
      setProcessingApproval(null);
    }
  };

  return (
    <div className={`event-management ${isDarkMode ? 'dark-theme' : ''}`}>
      <AdminPageHeader 
        title="Quản lý sự kiện"
        showBackButton={false}
      />

      <div className="filters-section">
        <div className="filters-row">
          <div className="search-box">
            <input
              type="text"
              placeholder="Tìm kiếm sự kiện..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <span className="search-icon">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="7" cy="7" r="4" stroke="currentColor" strokeWidth="1.5"/>
                <path d="M10 10L13 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </span>
          </div>
          
          <div className="filter-group">
            <select 
              value={categoryFilter} 
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="filter-select"
            >
              <option value="all">Tất cả danh mục</option>
              {eventTypes.filter(type => type.isActive).map(eventType => (
                <option key={eventType.id} value={eventType.name}>
                  {eventType.name}
                </option>
              ))}
            </select>
            
            <div className="status-filter-buttons">
              <button
                className={`status-btn ${statusFilter === 'inactive' ? 'active' : ''}`}
                onClick={() => {
                  setStatusFilter(statusFilter === 'inactive' ? 'all' : 'inactive');
                  setTimelineStatusFilter('all');
                }}
              >
                Chờ duyệt
              </button>
              <button
                className={`status-btn ${statusFilter === 'active' ? 'active' : ''}`}
                onClick={() => {
                  const newStatus = statusFilter === 'active' ? 'all' : 'active';
                  setStatusFilter(newStatus);
                  setTimelineStatusFilter('all');
                }}
              >
                Đã duyệt
              </button>
              <button
                className={`status-btn ${statusFilter === 'cancelled' ? 'active' : ''}`}
                onClick={() => {
                  setStatusFilter(statusFilter === 'cancelled' ? 'all' : 'cancelled');
                  setTimelineStatusFilter('all');
                }}
              >
                Đã hủy
              </button>
            </div>
          </div>
        </div>
      </div>

      {statusFilter === 'active' && (
        <div className="timeline-status-filter-row">
          <div className="timeline-status-filter-buttons">
            <button
              className={`timeline-status-btn ${timelineStatusFilter === 'upcoming' ? 'active' : ''}`}
              onClick={() => setTimelineStatusFilter(timelineStatusFilter === 'upcoming' ? 'all' : 'upcoming')}
            >
              Sắp diễn ra
            </button>
            <button
              className={`timeline-status-btn ${timelineStatusFilter === 'active' ? 'active' : ''}`}
              onClick={() => setTimelineStatusFilter(timelineStatusFilter === 'active' ? 'all' : 'active')}
            >
              Đang diễn ra
            </button>
            <button
              className={`timeline-status-btn ${timelineStatusFilter === 'ended' ? 'active' : ''}`}
              onClick={() => setTimelineStatusFilter(timelineStatusFilter === 'ended' ? 'all' : 'ended')}
            >
              Đã kết thúc
            </button>
          </div>
        </div>
      )}

      {/* Events List */}
      <div className="events-section">
        {loading ? (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Đang tải danh sách sự kiện...</p>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📅</div>
            <h3>Không có sự kiện nào</h3>
            <p>
              {searchTerm || statusFilter !== 'all' || categoryFilter !== 'all'
                ? 'Không tìm thấy sự kiện phù hợp với bộ lọc của bạn.'
                : 'Chưa có sự kiện nào trong hệ thống.'}
            </p>
          </div>
        ) : (
          <>
            <div className="events-grid">
              {paginatedEvents.map((event) => (
              <div key={event.id} className="event-card" onClick={() => openDetail(event)}>
                {event.image && (
                  <div className="card-image">
                    <img src={event.image} alt={event.title} />
                  </div>
                )}
                {/* Xóa badge status vì đã có filter "Sắp diễn ra" ở trên */}
                
                <div className="card-body">
                  <h3 className="card-title">{event.title}</h3>
                  <p className="card-description">{event.description || 'Không có mô tả'}</p>
                  
                  <div className="card-info">
                    <div className="info-item">
                      <span className="info-icon">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <rect x="3" y="4" width="10" height="9" rx="1" stroke="currentColor" strokeWidth="1.2"/>
                          <path d="M3 6H13M6 3V6M10 3V6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                        </svg>
                      </span>
                      <span className="info-text">
                        {new Date(event.startDate).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                    <div className="info-item">
                      <span className="info-icon">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M8 2C5.5 2 3.5 4 3.5 6.5C3.5 9.5 8 13 8 13C8 13 12.5 9.5 12.5 6.5C12.5 4 10.5 2 8 2Z" stroke="currentColor" strokeWidth="1.2"/>
                          <circle cx="8" cy="6.5" r="1.5" fill="currentColor"/>
                        </svg>
                      </span>
                      <span className="info-text">{event.location || 'Chưa có địa điểm'}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-icon">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M2 4H14M2 8H14M2 12H10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                          <circle cx="12" cy="12" r="2" stroke="currentColor" strokeWidth="1.2"/>
                        </svg>
                      </span>
                      <span className="info-text">{event.category || 'Chưa phân loại'}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-icon">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <circle cx="8" cy="5" r="2.5" stroke="currentColor" strokeWidth="1.2"/>
                          <path d="M4 13C4 11 5.5 9 8 9C10.5 9 12 11 12 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                        </svg>
                      </span>
                      <span className="info-text">{event.organizer}</span>
                    </div>
                    <div className="info-item">
                      <span className="info-icon">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <rect x="3" y="4" width="10" height="8" rx="1" stroke="currentColor" strokeWidth="1.2"/>
                          <path d="M5 6H11M5 8H11M5 10H9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                        </svg>
                      </span>
                      <span className="info-text">{formatPrice(event.price)}</span>
                    </div>
                  </div>
                </div>
                
                <div className="card-footer">
                  {event.status === 'inactive' && (
                    <>
                      <button
                        className="btn btn-approve"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApproveEvent(event.id);
                        }}
                        disabled={processingApproval === event.id}
                      >
                        {processingApproval === event.id ? (
                          <>
                            <span className="btn-loader"></span>
                            <span>Đang xử lý...</span>
                          </>
                        ) : (
                          <>
                            <svg className="btn-icon" width="18" height="18" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M16.7071 5.29289C17.0976 5.68342 17.0976 6.31658 16.7071 6.70711L8.70711 14.7071C8.31658 15.0976 7.68342 15.0976 7.29289 14.7071L3.29289 10.7071C2.90237 10.3166 2.90237 9.68342 3.29289 9.29289C3.68342 8.90237 4.31658 8.90237 4.70711 9.29289L8 12.5858L15.2929 5.29289C15.6834 4.90237 16.3166 4.90237 16.7071 5.29289Z" fill="currentColor"/>
                            </svg>
                            <span>Duyệt</span>
                          </>
                        )}
                      </button>
                      <button
                        className="btn btn-reject"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRejectEvent(event.id);
                        }}
                        disabled={processingApproval === event.id}
                      >
                        {processingApproval === event.id ? (
                          <>
                            <span className="btn-loader"></span>
                            <span>Đang xử lý...</span>
                          </>
                        ) : (
                          <>
                            <svg className="btn-icon" width="18" height="18" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M5.70711 5.29289C5.31658 4.90237 4.68342 4.90237 4.29289 5.29289C3.90237 5.68342 3.90237 6.31658 4.29289 6.70711L8.58579 11L4.29289 15.2929C3.90237 15.6834 3.90237 16.3166 4.29289 16.7071C4.68342 17.0976 5.31658 17.0976 5.70711 16.7071L10 12.4142L14.2929 16.7071C14.6834 17.0976 15.3166 17.0976 15.7071 16.7071C16.0976 16.3166 16.0976 15.6834 15.7071 15.2929L11.4142 11L15.7071 6.70711C16.0976 6.31658 16.0976 5.68342 15.7071 5.29289C15.3166 4.90237 14.6834 4.90237 14.2929 5.29289L10 9.58579L5.70711 5.29289Z" fill="currentColor"/>
                            </svg>
                            <span>Từ chối</span>
                          </>
                        )}
                      </button>
                    </>
                  )}
                  {event.status !== 'inactive' && (
                    <div className="card-actions">
                      <button
                        className="btn btn-danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteEvent(event.id);
                        }}
                      >
                        <svg className="icon-delete" width="16" height="16" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M3 6H17M6 6V5C6 4.44772 6.44772 4 7 4H13C13.5523 4 14 4.44772 14 5V6M6 6H14M6 6V16C6 16.5523 6.44772 17 7 17H13C13.5523 17 14 16.5523 14 16V6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M9 9V14M11 9V14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        <span>Xóa</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
              ))}
            </div>

            {totalFiltered > 0 && (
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
                    Hiển thị {pageStart}-{pageEnd} / {totalFiltered} sự kiện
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
          </>
        )}
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="modal-overlay">
          <div className="modal reject-modal">
            <div className="modal-header">
              <h3>Từ chối sự kiện</h3>
              <button className="close" onClick={() => {
                setShowRejectModal(false);
                setRejectingEventId(null);
                setRejectReason('');
              }}>
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <p>Vui lòng nhập lý do từ chối sự kiện này:</p>
              <textarea
                className="reject-reason-input"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Nhập lý do từ chối..."
                rows={5}
              />
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-cancel"
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectingEventId(null);
                  setRejectReason('');
                }}
              >
                Hủy
              </button>
              <button
                className="btn btn-danger"
                onClick={confirmRejectEvent}
                disabled={!rejectReason.trim() || !!processingApproval}
              >
                {processingApproval ? 'Đang xử lý...' : 'Xác nhận từ chối'}
              </button>
            </div>
          </div>
        </div>
      )}


      {showDetailModal && selectedEvent && (
        <div className="modal-overlay event-detail-overlay">
          <div className="modal event-detail-modal">
            <div className="modal-header event-detail-header">
              <div className="header-content">
                <h3>Chi tiết sự kiện</h3>
                <p>{selectedEvent.title}</p>
              </div>
              <button className="close" onClick={() => setShowDetailModal(false)}>
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
            
            <div className="modal-body event-detail-body">
              <div className="event-detail-content">
                <div className="detail-section">
                  <div className="detail-image">
                    {selectedEvent.image ? (
                      <img src={selectedEvent.image} alt={selectedEvent.title} />
                    ) : (
                      <div className="image-placeholder">
                        <span className="placeholder-icon">📅</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="detail-info">
                    <div className="info-row">
                      <span 
                        className="info-label"
                        style={{ color: isDarkMode ? '#d1d5db' : undefined }}
                      >
                        Trạng thái sự kiện:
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
                        Ngày bắt đầu:
                      </span>
                      <span 
                        className="info-value"
                        style={{ color: isDarkMode ? '#ffffff' : undefined }}
                      >
                        {(() => {
                          try {
                            const dateStr = selectedEvent.startDate;
                            if (!dateStr) return '';
                            
                            // Parse ISO string directly: "2025-12-02T00:00:00.000Z" or "2025-12-02T07:00:00.000Z"
                            // Extract date part before 'T' or space
                            const datePart = String(dateStr).split('T')[0].split(' ')[0];
                            const dateMatch = datePart.match(/^(\d{4})-(\d{2})-(\d{2})$/);
                            
                            if (dateMatch) {
                              const year = parseInt(dateMatch[1], 10);
                              const month = parseInt(dateMatch[2], 10);
                              const day = parseInt(dateMatch[3], 10);
                              // Return in DD/MM/YYYY format
                              return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
                            }
                            
                            // Fallback: try to parse as Date and extract UTC components
                            const date = new Date(dateStr);
                            if (!isNaN(date.getTime())) {
                              // Use UTC methods to avoid timezone conversion
                              const day = String(date.getUTCDate()).padStart(2, '0');
                              const month = String(date.getUTCMonth() + 1).padStart(2, '0');
                              const year = date.getUTCFullYear();
                              return `${day}/${month}/${year}`;
                            }
                            
                            return '';
                          } catch {
                            return '';
                          }
                        })()}
                      </span>
                    </div>
                    
                    <div className="info-row">
                      <span 
                        className="info-label"
                        style={{ color: isDarkMode ? '#d1d5db' : undefined }}
                      >
                        Ngày kết thúc:
                      </span>
                      <span 
                        className="info-value"
                        style={{ color: isDarkMode ? '#ffffff' : undefined }}
                      >
                        {(() => {
                          try {
                            const dateStr = selectedEvent.endDate;
                            if (!dateStr) return '';
                            
                            // Parse ISO string directly: "2025-12-02T00:00:00.000Z" or "2025-12-02T07:00:00.000Z"
                            // Extract date part before 'T' or space
                            const datePart = String(dateStr).split('T')[0].split(' ')[0];
                            const dateMatch = datePart.match(/^(\d{4})-(\d{2})-(\d{2})$/);
                            
                            if (dateMatch) {
                              const year = parseInt(dateMatch[1], 10);
                              const month = parseInt(dateMatch[2], 10);
                              const day = parseInt(dateMatch[3], 10);
                              // Return in DD/MM/YYYY format
                              return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
                            }
                            
                            // Fallback: try to parse as Date and extract UTC components
                            const date = new Date(dateStr);
                            if (!isNaN(date.getTime())) {
                              // Use UTC methods to avoid timezone conversion
                              const day = String(date.getUTCDate()).padStart(2, '0');
                              const month = String(date.getUTCMonth() + 1).padStart(2, '0');
                              const year = date.getUTCFullYear();
                              return `${day}/${month}/${year}`;
                            }
                            
                            return '';
                          } catch {
                            return '';
                          }
                        })()}
                      </span>
                    </div>
                    
                    <div className="info-row info-row-location">
                      <span 
                        className="info-label"
                        style={{ color: isDarkMode ? '#d1d5db' : undefined }}
                      >
                        Địa điểm:
                      </span>
                      <span 
                        className="info-value info-value-location"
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
                        Người tổ chức:
                      </span>
                      <span 
                        className="info-value"
                        style={{ color: isDarkMode ? '#ffffff' : undefined }}
                      >
                        {selectedEvent.organizer}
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
                
                {/* Xóa detail-message vì đã có filter "Sắp diễn ra" ở trên */}
              </div>
            </div>
            
            {/* Xóa footer vì đã có nút close ở header */}
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal */}
      {showConfirmModal && confirmConfig && (
        <div className="confirmation-modal-overlay" onClick={hideConfirmation}>
          <div className="confirmation-modal" onClick={(e) => e.stopPropagation()}>
            <div className="confirmation-modal-content">
              <div className={`confirmation-icon ${confirmConfig.type || 'info'}`}>
                {confirmConfig.type === 'danger' && '🗑️'}
                {confirmConfig.type === 'warning' && '⚠️'}
                {confirmConfig.type === 'success' && '✓'}
                {(!confirmConfig.type || confirmConfig.type === 'info') && 'ℹ️'}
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
                  onClick={() => {
                    if (confirmConfig.onCancel) {
                      confirmConfig.onCancel();
                    }
                    hideConfirmation();
                  }}
                >
                  Hủy bỏ
                </button>
                <button 
                  className={`confirmation-btn btn-confirm ${confirmConfig.type || 'info'}`}
                  onClick={handleConfirm}
                >
                  Xác nhận
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notification Modal */}
      {showNotification && notificationConfig && (
        <div className="notification-modal-overlay" onClick={hideNotification}>
          <div className="notification-modal" onClick={(e) => e.stopPropagation()}>
            <div className={`notification-content ${notificationConfig.type}`}>
              <div className="notification-icon">
                {notificationConfig.type === 'success' && (
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                    <path d="M8 12L11 15L16 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
                {notificationConfig.type === 'error' && (
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                    <path d="M12 8V12M12 16H12.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                )}
                {notificationConfig.type === 'warning' && (
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 9V13M12 17H12.01M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
                {notificationConfig.type === 'info' && (
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                    <path d="M12 16V12M12 8H12.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                )}
              </div>
              <p className="notification-message">{notificationConfig.message}</p>
              {!notificationConfig.autoClose && (
                <button className="notification-close-btn" onClick={hideNotification}>
                  Đóng
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EventManagement;