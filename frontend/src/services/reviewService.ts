/**
 * Review Service
 * Handles API calls for event reviews
 */

import axiosClient from '../api/axiosClient';
import { EventData, ReviewFormData } from '../features/user/review/detail/EventReviewDetailPage';

// Mock data for development - Mapping với tickets trong MyTicketsPage
const MOCK_EVENTS: Record<string, EventData> = {
  EVT123: {
    id: 'EVT123',
    title: 'Lễ hội âm nhạc Hà Nội 2025',
    date: '2025-03-15',
    venue: 'Nhà hát lớn Hà Nội',
    cover: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1200&h=600&fit=crop',
    organizer: {
      name: 'Công ty Tổ chức Sự kiện ABC',
      logo: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=200&h=200&fit=crop',
    },
  },
  EVT456: {
    id: 'EVT456',
    title: 'Workshop Marketing Digital',
    date: '2025-02-22',
    venue: 'Trung tâm Hội nghị Quốc gia',
    cover: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=1200&h=600&fit=crop',
    organizer: {
      name: 'Tech Events Vietnam',
      logo: 'https://images.unsplash.com/photo-1551434678-e076c223a692?w=200&h=200&fit=crop',
    },
  },
  EVT789: {
    id: 'EVT789',
    title: 'Cuộc thi Startup Innovation',
    date: '2025-04-05',
    venue: 'Khu công nghệ cao Hòa Lạc',
    cover: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&h=600&fit=crop',
    organizer: {
      name: 'Innovation Hub Vietnam',
      logo: 'https://images.unsplash.com/photo-1551434678-e076c223a692?w=200&h=200&fit=crop',
    },
  },
  EVT999: {
    id: 'EVT999',
    title: 'Concert Pop Music Festival 2025',
    date: '2025-12-20',
    venue: 'Sân vận động Quốc gia Mỹ Đình',
    cover: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1200&h=600&fit=crop',
    organizer: {
      name: 'Music Festival Organizer',
      logo: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=200&h=200&fit=crop',
    },
  },
  EVT888: {
    id: 'EVT888',
    title: 'Tech Conference 2025',
    date: '2025-06-25',
    venue: 'Trung tâm Hội nghị Quốc tế',
    cover: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=1200&h=600&fit=crop',
    organizer: {
      name: 'Tech Conference Vietnam',
      logo: 'https://images.unsplash.com/photo-1551434678-e076c223a692?w=200&h=200&fit=crop',
    },
  },
};

/**
 * Get event by ID
 * ✅ FIXED: Luôn ưu tiên gọi API thật, chỉ fallback về mock nếu API thất bại và eventId là mock ID
 */
export const getEventById = async (eventId: string): Promise<EventData> => {
  // Kiểm tra xem eventId có phải là MongoDB ObjectId không (24 ký tự hex)
  const isMongoObjectId = /^[0-9a-fA-F]{24}$/.test(eventId);
  // Kiểm tra xem eventId có phải là mock ID không
  const isMockId = eventId in MOCK_EVENTS;

  // Luôn thử gọi API thật trước (đặc biệt với MongoDB ObjectId)
  try {
    const response = await axiosClient.get(`/api/events/${eventId}`);
    const data = response.data as any;
    const backendEvent = data.data || data.event || data;
    
    // Map backend event format sang EventData format
    if (backendEvent) {
      // Format date từ startTime
      let eventDate = '';
      if (backendEvent.startTime) {
        const startDate = new Date(backendEvent.startTime);
        eventDate = startDate.toISOString().split('T')[0]; // YYYY-MM-DD
      }
      
      // Format venue
      let venue = 'Chưa có địa điểm';
      if (backendEvent.venue && typeof backendEvent.venue === 'object' && backendEvent.venue.name) {
        venue = backendEvent.venue.name;
      } else if (backendEvent.customVenue) {
        const parts: string[] = [];
        if (backendEvent.customVenue.street) parts.push(backendEvent.customVenue.street);
        if (backendEvent.customVenue.ward) {
          const ward = typeof backendEvent.customVenue.ward === 'object' 
            ? backendEvent.customVenue.ward.name 
            : backendEvent.customVenue.ward;
          if (ward) parts.push(ward);
        }
        if (backendEvent.customVenue.district) {
          const district = typeof backendEvent.customVenue.district === 'object' 
            ? backendEvent.customVenue.district.name 
            : backendEvent.customVenue.district;
          if (district) parts.push(district);
        }
        if (backendEvent.customVenue.province) {
          const province = typeof backendEvent.customVenue.province === 'object' 
            ? backendEvent.customVenue.province.name 
            : backendEvent.customVenue.province;
          if (province) parts.push(province);
        }
        if (parts.length > 0) {
          venue = parts.join(', ');
        }
      } else if (typeof backendEvent.venue === 'string') {
        venue = backendEvent.venue;
      }
      
      // Format organizer
      let organizerName = 'Organizer';
      let organizerLogo = '';
      if (backendEvent.organizerId && typeof backendEvent.organizerId === 'object') {
        organizerName = backendEvent.organizerId.name || 'Organizer';
        organizerLogo = backendEvent.organizerId.avatar || '';
      }
      
      return {
        id: backendEvent._id?.toString() || backendEvent.id || eventId,
        title: backendEvent.name || 'Sự kiện',
        date: eventDate,
        venue: venue,
        cover: backendEvent.coverImage || backendEvent.eventImage || '',
        organizer: {
          name: organizerName,
          logo: organizerLogo,
        },
      };
    }
    
    throw new Error('Event data format invalid');
  } catch (error: any) {
    console.error('Error fetching event from API:', error);
    
    // Nếu eventId là MongoDB ObjectId, không dùng mock (vì mock không có ObjectId)
    if (isMongoObjectId) {
      throw new Error(error.response?.data?.message || 'Event not found');
    }
    
    // Nếu eventId là mock ID và API thất bại, fallback về mock
    if (isMockId) {
      console.warn('API failed, using mock data for:', eventId);
      await new Promise((resolve) => setTimeout(resolve, 500));
      return MOCK_EVENTS[eventId];
    }
    
    // Nếu không phải mock ID và không phải ObjectId, throw error
    throw new Error(error.response?.data?.message || 'Event not found');
  }
};

/**
 * Submit event review
 * ✅ FIXED: Sử dụng đúng endpoint backend: POST /api/feedback/events/:eventId
 * Backend yêu cầu field 'comment' thay vì 'text'
 */
export const submitEventReview = async (
  eventId: string,
  reviewData: ReviewFormData
): Promise<any> => {
  // Check if we're using mock data
  const USE_MOCK = process.env.REACT_APP_USE_MOCK_API === 'true' || !process.env.REACT_APP_API_URL;

  if (USE_MOCK) {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Mock response
    return {
      id: `R${Date.now()}`,
      eventId,
      tags: reviewData.tags || [],
      text: reviewData.text || '',
      anonymous: reviewData.anonymous,
      createdAt: new Date().toISOString(),
    };
  }

  try {
    // Create FormData for multipart upload
    const formData = new FormData();
    
    // Backend yêu cầu field 'comment' thay vì 'text'
    if (reviewData.text) {
      formData.append('comment', reviewData.text);
    }
    
    // Tags: Backend có thể nhận array hoặc JSON string
    if (reviewData.tags && reviewData.tags.length > 0) {
      formData.append('tags', JSON.stringify(reviewData.tags));
    }
    
    // Append images if they exist
    // Backend sử dụng cloudinaryUpload với field name 'images'
    if (reviewData.images && reviewData.images.length > 0) {
      reviewData.images.forEach((image) => {
        formData.append('images', image);
      });
    }

    // ✅ FIXED: Sử dụng đúng endpoint backend
    const response = await axiosClient.post(`/api/feedback/events/${eventId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  } catch (error: any) {
    console.error('Error submitting review:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.details || 
                        'Failed to submit review';
    throw new Error(errorMessage);
  }
};

