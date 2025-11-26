import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import EventCategoryManager from '../../../components/admin/EventCategoryManager';
import adminService, { AdminEvent } from '../../../services/adminService';
import { createAdminEvent, updateAdminEvent, deleteAdminEvent } from '../../../services/eventService';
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
  const { t } = useTranslation();
  
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [eventTypes, setEventTypes] = useState<any[]>([]);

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
        
        alert(errorMessage);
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


  const deleteSelected = async () => {
    if (!window.confirm(t('event.deleteConfirm'))) {
      return;
    }

    try {
      // Delete all selected events
      const deletePromises = selectedEvents.map(id => deleteAdminEvent(id));
      await Promise.all(deletePromises);
      
      // Remove from local state
      setEvents(prev => prev.filter(event => !selectedEvents.includes(event.id)));
      setSelectedEvents([]);
      alert(`Đã xóa ${selectedEvents.length} sự kiện thành công!`);
    } catch (error: any) {
      console.error('❌ [EventManagement] Error deleting selected events:', error);
      alert('Không thể xóa một số sự kiện. Vui lòng thử lại.');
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
        alert('Vui lòng điền đầy đủ thông tin bắt buộc (Tên sự kiện, Ngày và giờ bắt đầu, Ngày và giờ kết thúc)');
        setSaving(false);
        return;
      }

      if (!form.ticketSaleStartDate || !form.ticketSaleStartTime || !form.ticketSaleEndDate || !form.ticketSaleEndTime) {
        alert('Vui lòng điền đầy đủ thông tin bán vé (Ngày và giờ bắt đầu bán, Ngày và giờ kết thúc bán)');
        setSaving(false);
        return;
      }

      // Find event type ID from category name or use category as ID
      const eventType = eventTypes.find(et => 
        et.name === form.category || 
        et.id === form.category
      );
      
      if (!eventType && !form.category) {
        alert('Vui lòng chọn loại sự kiện');
        setSaving(false);
        return;
      }

      if (!form.coverImage && !editingEvent) {
        alert('Vui lòng chọn ảnh bìa (coverImage)');
        setSaving(false);
        return;
      }

      if (!form.organizerName) {
        alert('Vui lòng nhập tên người tổ chức');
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
        alert('Ngày tháng không hợp lệ. Vui lòng kiểm tra lại.');
        setSaving(false);
        return;
      }
      
      if (endDateTime <= startDateTime) {
        alert('Ngày kết thúc phải sau ngày bắt đầu.');
        setSaving(false);
        return;
      }

      if (ticketSaleEndDateTime <= ticketSaleStartDateTime) {
        alert('Ngày kết thúc bán vé phải sau ngày bắt đầu bán vé.');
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

      let result;
      if (editingEvent) {
        // Update existing event
        const eventId = editingEvent.id;
        console.log('📤 [EventManagement] Updating event:', {
          eventId,
          formData: Object.fromEntries(formData.entries())
        });
        
        try {
          result = await updateAdminEvent(eventId, formData);
          console.log('✅ [EventManagement] Event updated:', result);
          alert('Cập nhật sự kiện thành công!');
        } catch (updateError: any) {
          console.error('❌ [EventManagement] Update error:', updateError);
          throw updateError;
        }
      } else {
        // Create new event
        console.log('📤 [EventManagement] Creating event:', {
          formData: Object.fromEntries(formData.entries())
        });
        
        try {
          result = await createAdminEvent(formData);
          console.log('✅ [EventManagement] Event created:', result);
          alert('Tạo sự kiện thành công!');
        } catch (createError: any) {
          console.error('❌ [EventManagement] Create error:', createError);
          throw createError;
        }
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
      alert(error.message || 'Không thể lưu sự kiện. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const openDetail = (event: Event) => {
    setSelectedEvent(event);
    setShowDetailModal(true);
  };

  const openEditEvent = (event: Event) => {
    setEditingEvent(event);
    
    // Find event type ID from category name
    const eventType = eventTypes.find(et => 
      et.name === event.category || 
      et.id === event.category
    );
    
    // Parse dates from event (assuming they come as ISO strings or date strings)
    const startDate = event.startDate ? new Date(event.startDate) : new Date();
    const endDate = event.endDate ? new Date(event.endDate) : new Date();
    
    setForm({
      title: event.title,
      description: event.description,
      price: event.price,
      ticketsAvailable: event.ticketsAvailable,
      startDate: startDate.toISOString().split('T')[0],
      startTime: startDate.toTimeString().slice(0, 5),
      endDate: endDate.toISOString().split('T')[0],
      endTime: endDate.toTimeString().slice(0, 5),
      ticketSaleStartDate: startDate.toISOString().split('T')[0],
      ticketSaleStartTime: startDate.toTimeString().slice(0, 5),
      ticketSaleEndDate: endDate.toISOString().split('T')[0],
      ticketSaleEndTime: endDate.toTimeString().slice(0, 5),
      location: event.location,
      category: eventType?._id || eventType?.id || event.category || '',
      organizerName: event.organizer || '',
      organizerDescription: '',
      coverImage: null,
      eventImage: null,
      organizerLogo: null,
      coverImagePreview: event.image || '',
      eventImagePreview: event.image || '',
      organizerLogoPreview: ''
    });
    setShowAddModal(true);
  };

  const deleteEvent = async (id: string) => {
    if (!window.confirm(t('event.deleteConfirm'))) {
      return;
    }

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
      alert('Xóa sự kiện thành công!');
    } catch (error: any) {
      console.error('❌ [EventManagement] Error deleting event:', error);
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error?.details?.[0] ||
                          error.message || 
                          'Không thể xóa sự kiện. Vui lòng thử lại.';
      alert(errorMessage);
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
      text: category?.name || t('event.categoryOther'),
      color: category?.color || '#6B7280'
    };
  };

  return (
    <div className={`event-management ${isDarkMode ? 'dark-theme' : ''}`}>
      <AdminPageHeader 
        title={t('event.management')}
        showBackButton={false}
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
                      {t('event.startDate')} <span style={{color: 'red'}}>*</span>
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
                      {t('event.endDate')} <span style={{color: 'red'}}>*</span>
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
                      {t('event.eventType')}
                    </label>
                    <div className="select-wrapper">
                      <select 
                        className="form-select" 
                        value={form.category} 
                        onChange={e => setForm({ ...form, category: e.target.value })}
                      >
                        <option value="">{t('event.allCategories')}</option>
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
                
                {editingEvent && (
                  <div className="form-group">
                    <label className="form-label">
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
                  {t('event.cancel')}
                </button>
                <button 
                  className="btn btn-save" 
                  onClick={saveEvent}
                  disabled={saving}
                >
                  {saving ? 'Đang lưu...' : (editingEvent ? t('event.save') : t('event.create'))}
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