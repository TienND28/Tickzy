import React, { useState, useEffect } from 'react';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import adminService, { AdminEvent, approveEvent, rejectEvent } from '../../../services/adminService';
import { createAdminEvent, deleteAdminEvent } from '../../../services/eventService';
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
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [eventTypes, setEventTypes] = useState<any[]>([]);

  const [categories, setCategories] = useState<EventCategory[]>([
    { id: 'conference', name: 'Hội nghị', description: 'Các sự kiện hội nghị và hội thảo', icon: '🎤', color: '#3B82F6', isActive: true },
    { id: 'workshop', name: 'Workshop', description: 'Các buổi workshop và đào tạo', icon: '🛠️', color: '#10B981', isActive: true },
    { id: 'meetup', name: 'Gặp gỡ', description: 'Các sự kiện gặp gỡ và networking', icon: '🤝', color: '#F59E0B', isActive: true }
  ]);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [timelineStatusFilter, setTimelineStatusFilter] = useState<'all' | 'active' | 'upcoming' | 'ended'>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectingEventId, setRejectingEventId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processingApproval, setProcessingApproval] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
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

  const [form, setForm] = useState({
    title: '',
    description: '',
    price: 0,
    ticketsAvailable: 0,
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    ticketSaleStartDate: '',
    ticketSaleStartTime: '',
    ticketSaleEndDate: '',
    ticketSaleEndTime: '',
    location: '',
    category: '',
    organizerName: '',
    organizerDescription: '',
    coverImage: null as File | null,
    eventImage: null as File | null,
    organizerLogo: null as File | null,
    coverImagePreview: '',
    eventImagePreview: '',
    organizerLogoPreview: ''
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
          
          // Get event type name (could be ObjectId or populated object)
          const category = event.eventType?.name || 
                          (typeof event.eventType === 'string' ? event.eventType : 'conference') ||
                          'conference';
          
          // Status comes directly from EventApproval (item.status, not item.approval.status)
          const approvalStatus = item.status || 'pending';
          const status = approvalStatus === 'approved' ? 'active' : 
                        approvalStatus === 'rejected' ? 'cancelled' : 'inactive';
          
          return {
            id: event._id || event.id || item.eventId,
            title: event.name || event.title || event.draftTitle || 'Untitled Event',
            description: event.description || '',
            image: event.eventImage || event.coverImage || event.image || '',
            price: price,
            ticketsAvailable: ticketsAvailable,
            ticketsSold: event.ticketsSold || 0,
            startDate: event.startTime ? new Date(event.startTime).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
            endDate: event.endTime ? new Date(event.endTime).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
            location: location,
            category: category,
            status: status,
            organizer: event.organizer?.name || event.organizerName || 'Unknown',
          };
        });
        
        setEvents(mappedEvents);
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

  // Update categories when language changes
  useEffect(() => {
    setCategories([
      { id: 'conference', name: 'Hội nghị', description: 'Các sự kiện hội nghị và hội thảo', icon: '🎤', color: '#3B82F6', isActive: true },
      { id: 'workshop', name: 'Workshop', description: 'Các buổi workshop và đào tạo', icon: '🛠️', color: '#10B981', isActive: true },
      { id: 'meetup', name: 'Gặp gỡ', description: 'Các sự kiện gặp gỡ và networking', icon: '🤝', color: '#F59E0B', isActive: true }
    ]);
  }, []);

  const getEventStatus = (event: Event) => {
    // Nếu status là cancelled (từ chối), trả về ended
    if (event.status === 'cancelled') return 'ended';
    
    // Tính toán trạng thái dựa trên ngày (bỏ qua status từ database)
    // Logic:
    // - Ngày kết thúc đã qua → "Đã kết thúc"
    // - Đang trong khoảng thời gian sự kiện (từ ngày bắt đầu đến ngày kết thúc) → "Đang diễn ra"
    // - Chưa tới ngày bắt đầu → "Sắp diễn ra"
    const startDate = new Date(event.startDate);
    const endDate = new Date(event.endDate);
    const now = new Date();
    
    // Chuyển về đầu ngày (00:00:00) để so sánh chính xác
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const start = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
    const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
    
    // Ngày kết thúc đã qua → "Đã kết thúc"
    if (end < today) return 'ended';
    
    // Hôm nay nằm trong khoảng từ ngày bắt đầu đến ngày kết thúc (bao gồm cả hai ngày) → "Đang diễn ra"
    if (start <= today && end >= today) return 'active';
    
    // Ngày bắt đầu chưa tới → "Sắp diễn ra"
    if (start > today) return 'upcoming';
    
    // Mặc định là "Sắp diễn ra"
    return 'upcoming';
  };

  const getEventStatusText = (event: Event) => {
    // If status is explicitly set to cancelled, return translated text
    if (event.status === 'cancelled') return 'Đã hủy';
    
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
    const matchesCategory = categoryFilter === 'all' || event.category === categoryFilter;
    const matchesStatus = statusFilter === 'all' || event.status === statusFilter;
    
    // Nếu đang ở mục "Đã duyệt" (active), lọc thêm theo timeline status
    let matchesTimeline = true;
    if (statusFilter === 'active' && timelineStatusFilter !== 'all') {
      const eventTimelineStatus = getEventStatus(event);
      matchesTimeline = eventTimelineStatus === timelineStatusFilter;
    }
    
    return matchesSearch && matchesCategory && matchesStatus && matchesTimeline;
  });


  const openCreate = () => {
    setForm({
      title: '',
      description: '',
      price: 0,
      ticketsAvailable: 0,
      startDate: '',
      startTime: '',
      endDate: '',
      endTime: '',
      ticketSaleStartDate: '',
      ticketSaleStartTime: '',
      ticketSaleEndDate: '',
      ticketSaleEndTime: '',
      location: '',
      category: '',
      organizerName: '',
      organizerDescription: '',
      coverImage: null,
      eventImage: null,
      organizerLogo: null,
      coverImagePreview: '',
      eventImagePreview: '',
      organizerLogoPreview: ''
    });
    setShowAddModal(true);
  };

  const saveEvent = async () => {
    try {
      setSaving(true);
      
      // Validate required fields
      if (!form.title || !form.startDate || !form.startTime || !form.endDate || !form.endTime) {
        showNotificationModal('Vui lòng điền đầy đủ thông tin bắt buộc (Tên sự kiện, Ngày và giờ bắt đầu, Ngày và giờ kết thúc)', 'warning');
        setSaving(false);
        return;
      }

      if (!form.ticketSaleStartDate || !form.ticketSaleStartTime || !form.ticketSaleEndDate || !form.ticketSaleEndTime) {
        showNotificationModal('Vui lòng điền đầy đủ thông tin bán vé (Ngày và giờ bắt đầu bán, Ngày và giờ kết thúc bán)', 'warning');
        setSaving(false);
        return;
      }

      // Find event type ID from category name or use category as ID
      const eventType = eventTypes.find(et => 
        et.name === form.category || 
        et.id === form.category
      );
      
      if (!eventType && !form.category) {
        showNotificationModal('Vui lòng chọn loại sự kiện', 'warning');
        setSaving(false);
        return;
      }

      if (!form.coverImage) {
        showNotificationModal('Vui lòng chọn ảnh bìa (coverImage)', 'warning');
        setSaving(false);
        return;
      }

      if (!form.organizerName) {
        showNotificationModal('Vui lòng nhập tên người tổ chức', 'warning');
        setSaving(false);
        return;
      }

      // Combine date and time for startTime and endTime
      const startDateTime = new Date(`${form.startDate}T${form.startTime}`);
      const endDateTime = new Date(`${form.endDate}T${form.endTime}`);
      const ticketSaleStartDateTime = new Date(`${form.ticketSaleStartDate}T${form.ticketSaleStartTime}`);
      const ticketSaleEndDateTime = new Date(`${form.ticketSaleEndDate}T${form.ticketSaleEndTime}`);
      
      // Validate dates
      if (isNaN(startDateTime.getTime()) || isNaN(endDateTime.getTime()) || 
          isNaN(ticketSaleStartDateTime.getTime()) || isNaN(ticketSaleEndDateTime.getTime())) {
        showNotificationModal('Ngày tháng không hợp lệ. Vui lòng kiểm tra lại.', 'warning');
        setSaving(false);
        return;
      }
      
      if (endDateTime <= startDateTime) {
        showNotificationModal('Ngày kết thúc phải sau ngày bắt đầu.', 'warning');
        setSaving(false);
        return;
      }

      if (ticketSaleEndDateTime <= ticketSaleStartDateTime) {
        showNotificationModal('Ngày kết thúc bán vé phải sau ngày bắt đầu bán vé.', 'warning');
        setSaving(false);
        return;
      }

      // Create FormData for file uploads
      const formData = new FormData();
      
      // Add text fields
      formData.append('name', form.title.trim());
      if (form.description) {
        formData.append('description', form.description.trim());
      }
      formData.append('eventType', eventType?.id || form.category);
      formData.append('startTime', startDateTime.toISOString());
      formData.append('endTime', endDateTime.toISOString());
      formData.append('ticketSaleStartDate', ticketSaleStartDateTime.toISOString());
      formData.append('ticketSaleEndDate', ticketSaleEndDateTime.toISOString());
      
      // Add ticket types - try sending as array notation for multer
      // Backend expects array, so we'll send as JSON string and backend should parse
      const ticketTypesArray = [{
        name: 'Standard',
        price: Number(form.price) || 0,
        quantity: Number(form.ticketsAvailable) || 0
      }];
      formData.append('ticketTypes', JSON.stringify(ticketTypesArray));

      // Add organizer - send as JSON string
      // Backend will get organizerLogo from file upload and set it to organizer.logo
      const organizerData = {
        name: form.organizerName.trim(),
        logo: '', // Will be set by backend from organizerLogo file
        description: form.organizerDescription?.trim() || ''
      };
      formData.append('organizer', JSON.stringify(organizerData));

      // Handle location - check if it's a venue ID or custom venue
      if (form.location) {
        const locationParts = form.location.split(',').map(s => s.trim());
        if (locationParts.length >= 4) {
          // Custom venue format: street, ward, district, province
          const customVenueData = {
            country: 'Việt Nam',
            province: locationParts[locationParts.length - 1] || '',
            district: locationParts[locationParts.length - 2] || '',
            ward: locationParts[locationParts.length - 3] || '',
            street: locationParts.slice(0, -3).join(', ') || ''
          };
          formData.append('customVenue', JSON.stringify(customVenueData));
        } else {
          // Assume it's a venue ID (MongoDB ObjectId)
          formData.append('venue', form.location);
        }
      }
      
      // Debug: Log FormData contents
      console.log('📤 [EventManagement] FormData contents:', {
        name: form.title.trim(),
        eventType: eventType?.id || form.category,
        hasCoverImage: !!form.coverImage,
        hasEventImage: !!form.eventImage,
        hasOrganizerLogo: !!form.organizerLogo,
        ticketTypes: ticketTypesArray,
        organizer: organizerData
      });

      // Add file uploads (only if files are selected)
      if (form.coverImage) {
        formData.append('coverImage', form.coverImage);
      }
      if (form.eventImage) {
        formData.append('eventImage', form.eventImage);
      }
      if (form.organizerLogo) {
        formData.append('organizerLogo', form.organizerLogo);
      }

      // Create new event
      console.log('📤 [EventManagement] Creating event:', {
        formData: Object.fromEntries(formData.entries())
      });
      
      let result;
      try {
        result = await createAdminEvent(formData);
        console.log('✅ [EventManagement] Event created:', result);
        showNotificationModal('Tạo sự kiện thành công!', 'success');
      } catch (createError: any) {
        console.error('❌ [EventManagement] Create error:', createError);
        throw createError;
      }

      // Reload events list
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
        
        const category = event.eventType?.name || 
                        (typeof event.eventType === 'string' ? event.eventType : 'conference') ||
                        'conference';
        
        const approvalStatus = item.status || 'pending';
        const status = approvalStatus === 'approved' ? 'active' : 
                      approvalStatus === 'rejected' ? 'cancelled' : 'inactive';
        
        return {
          id: event._id || event.id || item.eventId,
          title: event.name || event.title || event.draftTitle || 'Untitled Event',
          description: event.description || '',
          image: event.eventImage || event.coverImage || event.image || '',
          price: price,
          ticketsAvailable: ticketsAvailable,
          ticketsSold: event.ticketsSold || 0,
          startDate: event.startTime ? new Date(event.startTime).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          endDate: event.endTime ? new Date(event.endTime).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          location: location,
          category: category,
          status: status,
          organizer: event.organizer?.name || event.organizerName || 'Unknown',
        };
      });
      
      setEvents(mappedEvents);
      setShowAddModal(false);
    } catch (error: any) {
      console.error('❌ [EventManagement] Error saving event:', error);
      showNotificationModal(error.message || 'Không thể lưu sự kiện. Vui lòng thử lại.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openDetail = (event: Event) => {
    setSelectedEvent(event);
    setShowDetailModal(true);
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
        
        const category = event.eventType?.name || 
                        (typeof event.eventType === 'string' ? event.eventType : 'conference') ||
                        'conference';
        
        const approvalStatus = item.status || 'pending';
        const status = approvalStatus === 'approved' ? 'active' : 
                      approvalStatus === 'rejected' ? 'cancelled' : 'inactive';
        
        return {
          id: event._id || event.id || item.eventId,
          title: event.name || event.title || event.draftTitle || 'Untitled Event',
          description: event.description || '',
          image: event.eventImage || event.coverImage || event.image || '',
          price: price,
          ticketsAvailable: ticketsAvailable,
          ticketsSold: event.ticketsSold || 0,
          startDate: event.startTime ? new Date(event.startTime).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          endDate: event.endTime ? new Date(event.endTime).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          location: location,
          category: category,
          status: status,
          organizer: event.organizer?.name || event.organizerName || 'Unknown',
        };
      });
      
      setEvents(mappedEvents);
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

  const handleFileUpload = (field: 'coverImage' | 'eventImage' | 'organizerLogo', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const preview = event.target?.result as string;
        setForm({ 
          ...form, 
          [field]: file,
          [`${field}Preview`]: preview
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const getCategoryBadge = (categoryId: string) => {
    const category = categories.find(cat => cat.id === categoryId);
    return {
      icon: category?.icon || '🎪',
      text: category?.name || 'Khác',
      color: category?.color || '#6B7280'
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
      await approveEvent(eventId);
      showNotificationModal('Sự kiện đã được duyệt thành công!', 'success');
      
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
        
        const category = event.eventType?.name || 
                        (typeof event.eventType === 'string' ? event.eventType : 'conference') ||
                        'conference';
        
        const approvalStatus = item.status || 'pending';
        const status = approvalStatus === 'approved' ? 'active' : 
                      approvalStatus === 'rejected' ? 'cancelled' : 'inactive';
        
        return {
          id: event._id || event.id || item.eventId,
          title: event.name || event.title || event.draftTitle || 'Untitled Event',
          description: event.description || '',
          image: event.eventImage || event.coverImage || event.image || '',
          price: price,
          ticketsAvailable: ticketsAvailable,
          ticketsSold: event.ticketsSold || 0,
          startDate: event.startTime ? new Date(event.startTime).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          endDate: event.endTime ? new Date(event.endTime).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          location: location,
          category: category,
          status: status,
          organizer: event.organizer?.name || event.organizerName || 'Unknown',
        };
      });
      
      setEvents(mappedEvents);
        } catch (error: any) {
          console.error('Error approving event:', error);
          showNotificationModal(error.message || 'Không thể duyệt sự kiện. Vui lòng thử lại.', 'error');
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
        
        const category = event.eventType?.name || 
                        (typeof event.eventType === 'string' ? event.eventType : 'conference') ||
                        'conference';
        
        const approvalStatus = item.status || 'pending';
        const status = approvalStatus === 'approved' ? 'active' : 
                      approvalStatus === 'rejected' ? 'cancelled' : 'inactive';
        
        return {
          id: event._id || event.id || item.eventId,
          title: event.name || event.title || event.draftTitle || 'Untitled Event',
          description: event.description || '',
          image: event.eventImage || event.coverImage || event.image || '',
          price: price,
          ticketsAvailable: ticketsAvailable,
          ticketsSold: event.ticketsSold || 0,
          startDate: event.startTime ? new Date(event.startTime).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          endDate: event.endTime ? new Date(event.endTime).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          location: location,
          category: category,
          status: status,
          organizer: event.organizer?.name || event.organizerName || 'Unknown',
        };
      });
      
      setEvents(mappedEvents);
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
        rightContent={
          <button className="btn btn-primary" onClick={openCreate}>
            <span className="btn-icon">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </span>
            <span>Tạo sự kiện</span>
          </button>
        }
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
              {categories.filter(cat => cat.isActive).map(category => (
                <option key={category.id} value={category.id}>
                  {category.icon} {category.name}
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
      </div>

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
          <div className="events-grid">
            {filteredEvents.map((event) => (
              <div key={event.id} className="event-card" onClick={() => openDetail(event)}>
                {event.image && (
                  <div className="card-image">
                    <img src={event.image} alt={event.title} />
                  </div>
                )}
                <div className="card-status">
                  <span className={`status-badge ${getEventStatus(event)}`}>
                    {getEventStatusText(event)}
                  </span>
                </div>
                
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
                    <div className="approval-actions" onClick={(e) => e.stopPropagation()}>
                      <button
                        className="btn btn-approve"
                        onClick={() => handleApproveEvent(event.id)}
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
                        onClick={() => handleRejectEvent(event.id)}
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
                    </div>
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

      {showAddModal && (
        <div className="modal-overlay event-modal-overlay">
          <div className="modal event-modal">
            <div className="modal-header event-modal-header">
              <div className="modal-title-section">
                <div className="modal-title-content">
                  <h3>Tạo sự kiện mới</h3>
                  <p>Tạo sự kiện mới vào hệ thống</p>
                </div>
              </div>
              <button className="close-btn" onClick={() => setShowAddModal(false)}>
                <span className="close-icon">
                  <svg width="18" height="18" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                </span>
              </button>
            </div>
            
            <div className="modal-body event-modal-body">
              <div className="form-section">
                <div className="form-group">
                  <label className="form-label">
                    Tên sự kiện
                  </label>
                  <div className="input-wrapper">
                    <input 
                      className="form-input" 
                      placeholder="Nhập tên sự kiện"
                      value={form.title} 
                      onChange={e => setForm({ ...form, title: e.target.value })} 
                    />
                    <div className="input-focus-line"></div>
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">
                    Mô tả
                  </label>
                  <div className="input-wrapper">
                    <textarea 
                      className="form-textarea" 
                      placeholder="Nhập mô tả sự kiện"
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
                      Giá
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
                      Số vé có sẵn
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
                      Ngày bắt đầu <span style={{color: 'red'}}>*</span>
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
                      Giờ bắt đầu <span style={{color: 'red'}}>*</span>
                    </label>
                    <div className="input-wrapper">
                      <input 
                        type="time" 
                        className="form-input" 
                        value={form.startTime} 
                        onChange={e => setForm({ ...form, startTime: e.target.value })} 
                      />
                      <div className="input-focus-line"></div>
                    </div>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">
                      Ngày kết thúc <span style={{color: 'red'}}>*</span>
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
                  <div className="form-group">
                    <label className="form-label">
                      Giờ kết thúc <span style={{color: 'red'}}>*</span>
                    </label>
                    <div className="input-wrapper">
                      <input 
                        type="time" 
                        className="form-input" 
                        value={form.endTime} 
                        onChange={e => setForm({ ...form, endTime: e.target.value })} 
                      />
                      <div className="input-focus-line"></div>
                    </div>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">
                      Ngày bắt đầu bán vé <span style={{color: 'red'}}>*</span>
                    </label>
                    <div className="input-wrapper">
                      <input 
                        type="date" 
                        className="form-input" 
                        value={form.ticketSaleStartDate} 
                        onChange={e => setForm({ ...form, ticketSaleStartDate: e.target.value })} 
                      />
                      <div className="input-focus-line"></div>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      Giờ bắt đầu bán vé <span style={{color: 'red'}}>*</span>
                    </label>
                    <div className="input-wrapper">
                      <input 
                        type="time" 
                        className="form-input" 
                        value={form.ticketSaleStartTime} 
                        onChange={e => setForm({ ...form, ticketSaleStartTime: e.target.value })} 
                      />
                      <div className="input-focus-line"></div>
                    </div>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">
                      Ngày kết thúc bán vé <span style={{color: 'red'}}>*</span>
                    </label>
                    <div className="input-wrapper">
                      <input 
                        type="date" 
                        className="form-input" 
                        value={form.ticketSaleEndDate} 
                        onChange={e => setForm({ ...form, ticketSaleEndDate: e.target.value })} 
                      />
                      <div className="input-focus-line"></div>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      Giờ kết thúc bán vé <span style={{color: 'red'}}>*</span>
                    </label>
                    <div className="input-wrapper">
                      <input 
                        type="time" 
                        className="form-input" 
                        value={form.ticketSaleEndTime} 
                        onChange={e => setForm({ ...form, ticketSaleEndTime: e.target.value })} 
                      />
                      <div className="input-focus-line"></div>
                    </div>
                  </div>
                </div>
                <div className="form-group">
                    <label className="form-label">
                      Địa điểm
                    </label>
                    <div className="input-wrapper">
                      <input 
                        className="form-input" 
                        placeholder="Nhập địa điểm"
                        value={form.location} 
                        onChange={e => setForm({ ...form, location: e.target.value })} 
                      />
                      <div className="input-focus-line"></div>
                    </div>
                  </div>
                
              <div className="form-row">
                <div className="form-group">
                    <label className="form-label">
                      Loại sự kiện
                    </label>
                    <div className="select-wrapper">
                      <select 
                        className="form-select" 
                        value={form.category} 
                        onChange={e => setForm({ ...form, category: e.target.value })}
                      >
                        <option value="">Tất cả danh mục</option>
                      {eventTypes.length > 0 ? (
                      eventTypes.map(eventType => (
                        <option 
                          key={eventType.id} 
                          value={eventType.id}
                        >
                          {eventType.name}
                          {!eventType.isActive ? ' (Inactive)' : ''}
                      </option>
                      ))
                    ) : (
                      <option value="" disabled>Đang tải loại sự kiện...</option>
                    )}
                  </select>
                      <div className="select-arrow">▼</div>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      Tên người tổ chức <span style={{color: 'red'}}>*</span>
                    </label>
                    <div className="input-wrapper">
                      <input 
                        className="form-input" 
                        placeholder="Nhập tên người tổ chức"
                        value={form.organizerName} 
                        onChange={e => setForm({ ...form, organizerName: e.target.value })} 
                      />
                      <div className="input-focus-line"></div>
                    </div>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Mô tả người tổ chức
                  </label>
                  <div className="input-wrapper">
                    <textarea 
                      className="form-textarea" 
                      placeholder="Nhập mô tả về người tổ chức (tùy chọn)"
                      value={form.organizerDescription} 
                      onChange={e => setForm({ ...form, organizerDescription: e.target.value })} 
                      rows={2}
                    />
                    <div className="input-focus-line"></div>
                  </div>
                </div>
                
                
                <div className="form-group">
                  <label className="form-label">
                    Ảnh bìa (Cover Image) <span style={{color: 'red'}}>*</span>
                  </label>
                  <div className="file-upload-wrapper">
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={(e) => handleFileUpload('coverImage', e)} 
                      className="file-input"
                    />
                    <div className="file-upload-display">
                      {form.coverImagePreview ? (
                        <div className="image-preview">
                          <img src={form.coverImagePreview} alt="Cover Preview" />
                        </div>
                      ) : (
                        <div className="file-upload-placeholder">
                          <span className="file-icon">📁</span>
                          <span className="file-text">Chưa chọn ảnh bìa</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Ảnh sự kiện (Event Image)
                  </label>
                  <div className="file-upload-wrapper">
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={(e) => handleFileUpload('eventImage', e)} 
                      className="file-input"
                    />
                    <div className="file-upload-display">
                      {form.eventImagePreview ? (
                        <div className="image-preview">
                          <img src={form.eventImagePreview} alt="Event Preview" />
                        </div>
                      ) : (
                        <div className="file-upload-placeholder">
                          <span className="file-icon">📁</span>
                          <span className="file-text">Chưa chọn ảnh sự kiện</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Logo người tổ chức (Organizer Logo)
                  </label>
                  <div className="file-upload-wrapper">
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={(e) => handleFileUpload('organizerLogo', e)} 
                      className="file-input"
                    />
                    <div className="file-upload-display">
                      {form.organizerLogoPreview ? (
                        <div className="image-preview">
                          <img src={form.organizerLogoPreview} alt="Logo Preview" />
                        </div>
                      ) : (
                        <div className="file-upload-placeholder">
                          <span className="file-icon">📁</span>
                          <span className="file-text">Chưa chọn logo</span>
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
                  Hủy
                </button>
                <button 
                  className="btn btn-save" 
                  onClick={saveEvent}
                  disabled={saving}
                >
                  {saving ? 'Đang lưu...' : 'Tạo'}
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
                    
                    <div className="info-row">
                      <span 
                        className="info-label"
                        style={{ color: isDarkMode ? '#d1d5db' : undefined }}
                      >
                        Địa điểm:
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
                        Người tổ chức:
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
                        Giá:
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
                        Vé:
                      </span>
                      <span 
                        className="info-value"
                        style={{ color: isDarkMode ? '#ffffff' : undefined }}
                      >
                        {selectedEvent.ticketsSold} / {selectedEvent.ticketsAvailable} vé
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
                      {getEventStatus(selectedEvent) === 'ended' ? (
                        <svg width="20" height="20" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <circle cx="8" cy="8" r="6" fill="currentColor"/>
                        </svg>
                      ) : getEventStatus(selectedEvent) === 'active' ? (
                        <svg width="20" height="20" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <circle cx="8" cy="8" r="6" fill="currentColor"/>
                        </svg>
                      ) : getEventStatus(selectedEvent) === 'upcoming' ? (
                        <svg width="20" height="20" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <circle cx="8" cy="8" r="5" stroke="currentColor" strokeWidth="1.5" fill="none"/>
                        </svg>
                      ) : (
                        <svg width="20" height="20" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                        </svg>
                      )}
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
                  <span className="btn-icon">
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                  </span>
                  Đóng
                </button>
              </div>
            </div>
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