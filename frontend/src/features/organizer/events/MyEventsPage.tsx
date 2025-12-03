import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { Calendar as CalendarIcon, Calendar, Clock, MapPin, Edit, Trash2, Eye, Settings, X, AlertTriangle } from "lucide-react";
import { FiMoon, FiSun } from "react-icons/fi";
import EventCalendar from "./components/EventCalendar";
import CreateEventForm from "../../event/CreateEventForm";
import { getOrganizerEvents, Event as ApiEvent } from "../../../services/eventService";
import orderService from "../../../services/orderService";
import { organizerWithdrawalApi } from "../../../services/organizerWithdrawalService";
import Toast from "../../../components/common/toast/Toast";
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
  status: "upcoming" | "ongoing" | "ended" | "past" | "pending" | "draft";
  category: string;
  description: string;
  price: number;
  attendees: number;
  updatedAt?: string; // Optional: timestamp when event was last updated
  startTime?: string; // ISO string format
  endTime?: string; // ISO string format
  approvalStatus?: string; // Approval status: "approved", "rejected", "pending"
}

// Helper function to format date without timezone conversion issues
// This ensures the date displayed matches the date stored in the database
const formatDateWithoutTimezone = (dateString: string | Date | null | undefined): string => {
  if (!dateString) return '';
  
  try {
    // If it's already a Date object, convert to ISO string first
    const date = dateString instanceof Date ? dateString.toISOString() : dateString;
    
    // Parse the date string to extract year, month, day directly
    // Handle ISO format: "2025-11-30T00:00:00.000Z" or "2025-11-30T07:00:00.000Z"
    const dateMatch = date.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (dateMatch) {
      const year = parseInt(dateMatch[1], 10);
      const month = parseInt(dateMatch[2], 10);
      const day = parseInt(dateMatch[3], 10);
      
      // Format as DD/MM/YYYY (Vietnamese format)
      return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
    }
    
    // Fallback: use Date object but extract UTC components to avoid timezone issues
    const dateObj = new Date(date);
    if (!isNaN(dateObj.getTime())) {
      // Use UTC methods to avoid timezone conversion
      const day = String(dateObj.getUTCDate()).padStart(2, '0');
      const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
      const year = dateObj.getUTCFullYear();
      return `${day}/${month}/${year}`;
    }
    
    return '';
  } catch (error) {
    console.error('Error formatting date:', error);
    return '';
  }
};

// Helper function to format time without timezone conversion issues
const formatTimeWithoutTimezone = (dateString: string | Date | null | undefined): string => {
  if (!dateString) return '';
  
  try {
    const date = dateString instanceof Date ? dateString : new Date(dateString);
    if (isNaN(date.getTime())) return '';
    
    // Use local time for display (time should show in user's local timezone)
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  } catch (error) {
    console.error('Error formatting time:', error);
    return '';
  }
};

// Helper function to determine event status based on time
const getEventTimeStatus = (
  startTime: Date | null,
  endTime: Date | null,
  isPublished: boolean,
  approvalStatus?: string
): "upcoming" | "ongoing" | "ended" | "pending" | "draft" => {
  const now = new Date();
  
  // If event is rejected by admin, it should be shown in "ended" tab
  if (approvalStatus === "rejected") {
    return "ended";
  }
  
  // If event is not published or not approved, it's pending
  if (!isPublished) {
    if (approvalStatus === "approved") {
      // Approved but not published yet - check time
      if (startTime && endTime) {
        if (now >= startTime && now <= endTime) {
          return "ongoing";
        } else if (now > endTime) {
          return "ended";
        } else {
          return "upcoming";
        }
      }
      return "upcoming";
    }
    return "pending";
  }
  
  // If published, determine status based on time
  if (startTime && endTime) {
    if (now >= startTime && now <= endTime) {
      return "ongoing"; // Event is currently happening
    } else if (now > endTime) {
      return "ended"; // Event has finished
    } else {
      return "upcoming"; // Event hasn't started yet
    }
  }
  
  // Fallback: if only startTime is available
  if (startTime) {
    if (now >= startTime) {
      return "ongoing"; // Assume ongoing if only startTime
    } else {
      return "upcoming";
    }
  }
  
  return "pending";
};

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
  const [withdrawalLoading, setWithdrawalLoading] = useState<{ [eventId: string]: boolean }>({});
  const [withdrawalStatus, setWithdrawalStatus] = useState<{ [eventId: string]: 'pending' | 'settled' | null }>({});
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info'; isVisible: boolean } | null>(null);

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

  // State for loading events from API
  const [loadingEvents, setLoadingEvents] = useState(false);
  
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

  // Load events from API and merge with localStorage
  useEffect(() => {
    const loadEventsFromAPI = async () => {
      try {
        setLoadingEvents(true);
        const apiEvents = await getOrganizerEvents();
        
        // Lấy số lượng attendees cho tất cả events
        const eventIds = apiEvents.map((apiEvent: any) => {
          const event = apiEvent.event || apiEvent;
          return event._id || event.id;
        }).filter((id: string) => id) as string[];
        
        // Gọi API để lấy số lượng attendees cho tất cả events cùng lúc
        const attendeesMap = await orderService.getAttendeesCountByEventIds(eventIds);
        
        // Map API events to MyEventsPage format
        const mappedEvents: Event[] = apiEvents.map((apiEvent: any) => {
          // Handle both direct event and wrapped event (from getByOrganizer)
          const event = apiEvent.event || apiEvent;
          const approval = apiEvent.approval;
          
          // Get approval status - can be from approval.status or directly from apiEvent.status
          const approvalStatus = approval?.status || apiEvent.status || undefined;
          
          // Debug log for rejected events
          if (approvalStatus === "rejected") {
            console.log('🔴 [MyEventsPage] Found rejected event:', {
              eventId: event._id || event.id,
              eventName: event.name,
              approvalStatus,
              approval: approval
            });
          }
          
          // Determine status based on time and approval
          const startTime = event.startTime ? new Date(event.startTime) : null;
          const endTime = event.endTime ? new Date(event.endTime) : null;
          const status = getEventTimeStatus(
            startTime,
            endTime,
            event.isPublished || false,
            approvalStatus
          );
          
          // Force status to "ended" if rejected
          const finalStatus = approvalStatus === "rejected" ? "ended" : status;
          
          // Format date and time (avoid timezone conversion issues)
          const date = formatDateWithoutTimezone(event.startTime);
          const time = formatTimeWithoutTimezone(event.startTime);
          
          // Format location
          let location = '';
          if (event.venue && typeof event.venue === 'object' && event.venue.name) {
            location = event.venue.name;
          } else if (event.customVenue) {
            const parts: string[] = [];
            if (event.customVenue.street) parts.push(event.customVenue.street);
            // Handle populated customVenue fields (ward, district, province can be objects)
            if (typeof event.customVenue.ward === 'object' && event.customVenue.ward.name) {
              parts.push(event.customVenue.ward.name);
            } else if (event.customVenue.ward) {
              parts.push(event.customVenue.ward);
            }
            if (typeof event.customVenue.district === 'object' && event.customVenue.district.name) {
              parts.push(event.customVenue.district.name);
            } else if (event.customVenue.district) {
              parts.push(event.customVenue.district);
            }
            if (typeof event.customVenue.province === 'object' && event.customVenue.province.name) {
              parts.push(event.customVenue.province.name);
            } else if (event.customVenue.province) {
              parts.push(event.customVenue.province);
            }
            location = parts.join(', ');
          } else if (typeof event.venue === 'string') {
            location = event.venue;
          }
          
          // Get category name
          const category = event.eventType && typeof event.eventType === 'object' 
            ? event.eventType.name || '' 
            : '';
          
          // Get price from ticketTypes
          const price = event.ticketTypes && event.ticketTypes.length > 0
            ? event.ticketTypes[0].price || 0
            : 0;
          
          const eventId = event._id || event.id || '';
          const attendeesCount = attendeesMap.get(eventId) || 0;
          
          const mappedEvent: Event = {
            id: eventId,
            title: event.name || '',
            date,
            time,
            location,
            image: event.coverImage || event.eventImage || '',
            status: finalStatus,
            category,
            description: event.description || '',
            price,
            attendees: attendeesCount, // ✅ Lấy từ orders API
            updatedAt: event.updatedAt || event.createdAt || new Date().toISOString(),
            startTime: event.startTime ? new Date(event.startTime).toISOString() : undefined,
            endTime: event.endTime ? new Date(event.endTime).toISOString() : undefined,
            approvalStatus: approvalStatus, // Store approval status
          };
          
          // Debug log for rejected events
          if (approvalStatus === "rejected") {
            console.log('🔴 [MyEventsPage] Mapped rejected event:', {
              id: mappedEvent.id,
              title: mappedEvent.title,
              status: mappedEvent.status,
              approvalStatus: mappedEvent.approvalStatus
            });
          }
          
          return mappedEvent;
        });
        
        // Check settlement status cho events đã kết thúc (sau khi map xong)
        const checkSettlementStatuses = async () => {
          const endedEvents = mappedEvents.filter(e => e.status === 'ended' || e.status === 'past');
          for (const event of endedEvents) {
            try {
              const settlementStatus = await organizerWithdrawalApi.checkSettlementStatus(event.id);
              if (settlementStatus.isSettled) {
                setWithdrawalStatus(prev => ({ ...prev, [event.id]: 'settled' }));
              }
            } catch (error) {
              console.error('Error checking settlement status:', error);
            }
          }
        };
        await checkSettlementStatuses();
        
        // Merge with localStorage events (API events take priority)
        const localStorageEvents = loadEventsFromStorage();
        const mergedEvents: Event[] = [];
        const apiEventIds = new Set(mappedEvents.map(e => e.id));
        
        // Add API events first (these have the latest approvalStatus)
        mergedEvents.push(...mappedEvents);
        
        // Add localStorage events that are not in API (only drafts should be kept)
        // Events that were deleted from backend should be removed from localStorage
        localStorageEvents.forEach((localEvent: Event) => {
          if (!apiEventIds.has(localEvent.id)) {
            // Only keep drafts that are not in API (they haven't been submitted yet)
            if (localEvent.status === "draft") {
              mergedEvents.push(localEvent);
            }
            // If it's not a draft and not in API, it was deleted - don't add it
          } else {
            // If event exists in both, update localStorage event with API data
            const apiEvent = mappedEvents.find(e => e.id === localEvent.id);
            if (apiEvent) {
              // Update localStorage with latest API data (especially approvalStatus)
              const updatedLocalEvents = localStorageEvents.map(e => 
                e.id === apiEvent.id ? apiEvent : e
              );
              saveEventsToStorage(updatedLocalEvents);
            }
          }
        });
        
        // Clean up localStorage: remove events that are not in API and not drafts
        const eventsToKeep = mergedEvents.filter(e => 
          apiEventIds.has(e.id) || e.status === "draft"
        );
        saveEventsToStorage(eventsToKeep);
        
        console.log('📊 [MyEventsPage] Merged events:', {
          total: mergedEvents.length,
          rejected: mergedEvents.filter(e => e.approvalStatus === "rejected").length,
          rejectedEvents: mergedEvents.filter(e => e.approvalStatus === "rejected").map(e => ({
            id: e.id,
            title: e.title,
            status: e.status,
            approvalStatus: e.approvalStatus
          }))
        });
        
        setMockEvents(mergedEvents);
      } catch (error) {
        console.error('Error loading events from API:', error);
        // If API fails, just use localStorage events
      } finally {
        setLoadingEvents(false);
      }
    };
    
    loadEventsFromAPI();
  }, []); // Load once on mount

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

    // Reload when page becomes visible (user returns to tab) - also reload from API
    const handleVisibilityChange = async () => {
      if (!document.hidden) {
        reloadEvents();
        // Also reload from API to get latest approved events
        try {
          const apiEvents = await getOrganizerEvents();
          
          // Lấy số lượng attendees cho tất cả events
          const eventIds = apiEvents.map((apiEvent: any) => {
            const event = apiEvent.event || apiEvent;
            return event._id || event.id;
          }).filter((id: string) => id) as string[];
          
          // Gọi API để lấy số lượng attendees cho tất cả events cùng lúc
          const attendeesMap = await orderService.getAttendeesCountByEventIds(eventIds);
          
          const mappedEvents: Event[] = apiEvents.map((apiEvent: any) => {
            const event = apiEvent.event || apiEvent;
            const approval = apiEvent.approval;
            
            // Get approval status - can be from approval.status or directly from apiEvent.status
            const approvalStatus = approval?.status || apiEvent.status || undefined;
            
            // Determine status based on time and approval
            const startTime = event.startTime ? new Date(event.startTime) : null;
            const endTime = event.endTime ? new Date(event.endTime) : null;
            const status = getEventTimeStatus(
              startTime,
              endTime,
              event.isPublished || false,
              approvalStatus
            );
            
            // Force status to "ended" if rejected
            const finalStatus = approvalStatus === "rejected" ? "ended" : status;
            
            // Format date and time (avoid timezone conversion issues)
            const date = formatDateWithoutTimezone(event.startTime);
            const time = formatTimeWithoutTimezone(event.startTime);
            
            let location = '';
            if (event.venue && typeof event.venue === 'object' && event.venue.name) {
              location = event.venue.name;
            } else if (event.customVenue) {
              const parts: string[] = [];
              if (event.customVenue.street) parts.push(event.customVenue.street);
              if (typeof event.customVenue.ward === 'object' && event.customVenue.ward.name) {
                parts.push(event.customVenue.ward.name);
              } else if (event.customVenue.ward) {
                parts.push(event.customVenue.ward);
              }
              if (typeof event.customVenue.district === 'object' && event.customVenue.district.name) {
                parts.push(event.customVenue.district.name);
              } else if (event.customVenue.district) {
                parts.push(event.customVenue.district);
              }
              if (typeof event.customVenue.province === 'object' && event.customVenue.province.name) {
                parts.push(event.customVenue.province.name);
              } else if (event.customVenue.province) {
                parts.push(event.customVenue.province);
              }
              location = parts.join(', ');
            } else if (typeof event.venue === 'string') {
              location = event.venue;
            }
            
            const category = event.eventType && typeof event.eventType === 'object' 
              ? event.eventType.name || '' 
              : '';
            
            const price = event.ticketTypes && event.ticketTypes.length > 0
              ? event.ticketTypes[0].price || 0
              : 0;
            
            const eventId = event._id || event.id || '';
            const attendeesCount = attendeesMap.get(eventId) || 0;
            
            return {
              id: eventId,
              title: event.name || '',
              date,
              time,
              location,
              image: event.coverImage || event.eventImage || '',
              status: finalStatus,
              category,
              description: event.description || '',
              price,
              attendees: attendeesCount, // ✅ Lấy từ orders API
              updatedAt: event.updatedAt || event.createdAt || new Date().toISOString(),
              startTime: event.startTime ? new Date(event.startTime).toISOString() : undefined,
              endTime: event.endTime ? new Date(event.endTime).toISOString() : undefined,
              approvalStatus: approvalStatus, // Store approval status
            } as Event;
          });
          
          const localStorageEvents = loadEventsFromStorage();
          const mergedEvents: Event[] = [];
          const apiEventIds = new Set(mappedEvents.map(e => e.id));
          
          // Add API events first (these have the latest approvalStatus)
          mergedEvents.push(...mappedEvents);
          
          // Add localStorage events that are not in API (only drafts should be kept)
          // Events that were deleted from backend should be removed from localStorage
          localStorageEvents.forEach((localEvent: Event) => {
            if (!apiEventIds.has(localEvent.id)) {
              // Only keep drafts that are not in API (they haven't been submitted yet)
              if (localEvent.status === "draft") {
                mergedEvents.push(localEvent);
              }
              // If it's not a draft and not in API, it was deleted - don't add it
            } else {
              // If event exists in both, API data takes priority
              const apiEvent = mappedEvents.find(e => e.id === localEvent.id);
              if (apiEvent) {
                // Update localStorage with latest API data
                const updatedLocalEvents = localStorageEvents.map(e => 
                  e.id === apiEvent.id ? apiEvent : e
                );
                saveEventsToStorage(updatedLocalEvents);
              }
            }
          });
          
          // Clean up localStorage: remove events that are not in API and not drafts
          const eventsToKeep = mergedEvents.filter(e => 
            apiEventIds.has(e.id) || e.status === "draft"
          );
          saveEventsToStorage(eventsToKeep);
          
          console.log('📊 [MyEventsPage] Visibility change - Merged events:', {
            total: mergedEvents.length,
            rejected: mergedEvents.filter(e => e.approvalStatus === "rejected").length
          });
          
          setMockEvents(mergedEvents);
        } catch (error) {
          console.error('Error reloading events from API on visibility change:', error);
        }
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
    if (statusParam && ['upcoming', 'ended', 'past', 'pending', 'draft'].includes(statusParam)) {
      setStatusFilter(statusParam);
    } else if (statusParam === 'ongoing') {
      // Redirect "ongoing" to "upcoming" since they're merged
      setStatusFilter('upcoming');
      const newSearchParams = new URLSearchParams(searchParams);
      newSearchParams.set('status', 'upcoming');
      setSearchParams(newSearchParams);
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
    // Reload from API when filter changes to "upcoming" or "ended" to get latest events
    // "upcoming" includes both upcoming and ongoing events
    // "ended" includes rejected events, so we need fresh data
    if (statusFilter === "upcoming" || statusFilter === "ended") {
      const loadEventsFromAPI = async () => {
        try {
          const apiEvents = await getOrganizerEvents();
          
          // Lấy số lượng attendees cho tất cả events
          const eventIds = apiEvents.map((apiEvent: any) => {
            const event = apiEvent.event || apiEvent;
            return event._id || event.id;
          }).filter((id: string) => id) as string[];
          
          // Gọi API để lấy số lượng attendees cho tất cả events cùng lúc
          const attendeesMap = await orderService.getAttendeesCountByEventIds(eventIds);
          
          // Map API events to MyEventsPage format (same logic as above)
          const mappedEvents: Event[] = apiEvents.map((apiEvent: any) => {
            const event = apiEvent.event || apiEvent;
            const approval = apiEvent.approval;
            
            // Get approval status - can be from approval.status or directly from apiEvent.status
            const approvalStatus = approval?.status || apiEvent.status || undefined;
            
            // Determine status based on time and approval
            const startTime = event.startTime ? new Date(event.startTime) : null;
            const endTime = event.endTime ? new Date(event.endTime) : null;
            const status = getEventTimeStatus(
              startTime,
              endTime,
              event.isPublished || false,
              approvalStatus
            );
            
            // Force status to "ended" if rejected
            const finalStatus = approvalStatus === "rejected" ? "ended" : status;
            
            // Format date and time (avoid timezone conversion issues)
            const date = formatDateWithoutTimezone(event.startTime);
            const time = formatTimeWithoutTimezone(event.startTime);
            
            let location = '';
            if (event.venue && typeof event.venue === 'object' && event.venue.name) {
              location = event.venue.name;
            } else if (event.customVenue) {
              const parts: string[] = [];
              if (event.customVenue.street) parts.push(event.customVenue.street);
              // Handle populated customVenue fields
              if (typeof event.customVenue.ward === 'object' && event.customVenue.ward.name) {
                parts.push(event.customVenue.ward.name);
              } else if (event.customVenue.ward) {
                parts.push(event.customVenue.ward);
              }
              if (typeof event.customVenue.district === 'object' && event.customVenue.district.name) {
                parts.push(event.customVenue.district.name);
              } else if (event.customVenue.district) {
                parts.push(event.customVenue.district);
              }
              if (typeof event.customVenue.province === 'object' && event.customVenue.province.name) {
                parts.push(event.customVenue.province.name);
              } else if (event.customVenue.province) {
                parts.push(event.customVenue.province);
              }
              location = parts.join(', ');
            } else if (typeof event.venue === 'string') {
              location = event.venue;
            }
            
            const category = event.eventType && typeof event.eventType === 'object' 
              ? event.eventType.name || '' 
              : '';
            
            const price = event.ticketTypes && event.ticketTypes.length > 0
              ? event.ticketTypes[0].price || 0
              : 0;
            
            const eventId = event._id || event.id || '';
            const attendeesCount = attendeesMap.get(eventId) || 0;
            
            return {
              id: eventId,
              title: event.name || '',
              date,
              time,
              location,
              image: event.coverImage || event.eventImage || '',
              status: finalStatus,
              category,
              description: event.description || '',
              price,
              attendees: attendeesCount, // ✅ Lấy từ orders API
              updatedAt: event.updatedAt || event.createdAt || new Date().toISOString(),
              startTime: event.startTime ? new Date(event.startTime).toISOString() : undefined,
              endTime: event.endTime ? new Date(event.endTime).toISOString() : undefined,
              approvalStatus: approvalStatus, // Store approval status
            } as Event;
          });
          
          // Merge with localStorage
          const localStorageEvents = loadEventsFromStorage();
          const mergedEvents: Event[] = [];
          const apiEventIds = new Set(mappedEvents.map(e => e.id));
          
          // Add API events first (these have the latest approvalStatus)
          mergedEvents.push(...mappedEvents);
          
          // Add localStorage events that are not in API (only drafts should be kept)
          // Events that were deleted from backend should be removed from localStorage
          localStorageEvents.forEach((localEvent: Event) => {
            if (!apiEventIds.has(localEvent.id)) {
              // Only keep drafts that are not in API (they haven't been submitted yet)
              if (localEvent.status === "draft") {
                mergedEvents.push(localEvent);
              }
              // If it's not a draft and not in API, it was deleted - don't add it
            } else {
              // If event exists in both, API data takes priority
              const apiEvent = mappedEvents.find(e => e.id === localEvent.id);
              if (apiEvent) {
                // Update localStorage with latest API data
                const updatedLocalEvents = localStorageEvents.map(e => 
                  e.id === apiEvent.id ? apiEvent : e
                );
                saveEventsToStorage(updatedLocalEvents);
              }
            }
          });
          
          // Clean up localStorage: remove events that are not in API and not drafts
          const eventsToKeep = mergedEvents.filter(e => 
            apiEventIds.has(e.id) || e.status === "draft"
          );
          saveEventsToStorage(eventsToKeep);
          
          console.log('📊 [MyEventsPage] Visibility change - Merged events:', {
            total: mergedEvents.length,
            rejected: mergedEvents.filter(e => e.approvalStatus === "rejected").length
          });
          
          setMockEvents(mergedEvents);
        } catch (error) {
          console.error('Error reloading events from API:', error);
          // Fallback to localStorage
          const loaded = loadEventsFromStorage();
          setMockEvents(loaded);
        }
      };
      
      loadEventsFromAPI();
    } else {
      // For other filters, just reload from localStorage
      const loaded = loadEventsFromStorage();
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
    }
  }, [statusFilter]);

  // Disable body scroll when modal is open
  useEffect(() => {
    if (showDetailsModal) {
      // Save current scroll position
      const scrollY = window.scrollY;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      document.body.style.overflow = 'hidden';
      
      return () => {
        // Restore scroll position when modal closes
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.width = '';
        document.body.style.overflow = '';
        window.scrollTo(0, scrollY);
      };
    }
  }, [showDetailsModal]);

  const statusFilters = [
    { id: "upcoming", label: "Sắp tới" },
    { id: "ended", label: "Đã kết thúc" },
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
      case "ongoing":
        return "status-badge-ongoing";
      case "ended":
      case "past":
        return "status-badge-ended";
      case "draft":
        return "status-badge-draft";
      default:
        return "";
    }
  };

  // Helper to recalculate event status based on current time
  const recalculateEventStatus = (event: Event): Event => {
    // If event is rejected, always keep it as "ended" status
    if (event.approvalStatus === "rejected") {
      return { ...event, status: "ended" };
    }
    
    // Only recalculate for events that have startTime and endTime
    if (event.startTime && event.endTime) {
      const startTime = new Date(event.startTime);
      const endTime = new Date(event.endTime);
      const now = new Date();
      
      // Recalculate status for published/approved events
      if (event.status === "upcoming" || event.status === "ongoing" || event.status === "ended" || event.status === "past") {
        if (now >= startTime && now <= endTime) {
          return { ...event, status: "ongoing" };
        } else if (now > endTime) {
          return { ...event, status: "ended" };
        } else {
          return { ...event, status: "upcoming" };
        }
      }
    }
    return event;
  };

  // Filter events based on status and recalculate status for time-based filters
  const filteredEvents = mockEvents
    .map(event => {
      // If event is rejected, ALWAYS set status to "ended" and keep approvalStatus
      if (event.approvalStatus === "rejected") {
        const rejectedEvent = { ...event, status: "ended" as const };
        console.log('🔴 [MyEventsPage] Processing rejected event in filter:', {
          id: rejectedEvent.id,
          title: rejectedEvent.title,
          status: rejectedEvent.status,
          approvalStatus: rejectedEvent.approvalStatus,
          statusFilter
        });
        return rejectedEvent;
      }
      
      // Recalculate status for time-based statuses to ensure accuracy
      if (statusFilter === "upcoming" || statusFilter === "ended") {
        return recalculateEventStatus(event);
      }
      return event;
    })
    .filter((event) => {
      // Handle legacy "past" status - map to "ended"
      if (statusFilter === "ended" && event.status === "past") {
        return true;
      }
      // If event is rejected, ALWAYS show it in "ended" tab
      if (statusFilter === "ended" && event.approvalStatus === "rejected") {
        console.log('✅ [MyEventsPage] Including rejected event in "ended" filter:', {
          id: event.id,
          title: event.title,
          status: event.status,
          approvalStatus: event.approvalStatus
        });
        return true;
      }
      // For "upcoming" filter, show both upcoming and ongoing events
      if (statusFilter === "upcoming") {
        return event.status === "upcoming" || event.status === "ongoing";
      }
      // Ensure status matches exactly for other filters
      const matches = event.status === statusFilter;
      if (statusFilter === "ended" && event.approvalStatus === "rejected" && !matches) {
        console.warn('⚠️ [MyEventsPage] Rejected event not matching filter:', {
          id: event.id,
          status: event.status,
          approvalStatus: event.approvalStatus,
          statusFilter
        });
      }
      return matches;
    })
    .sort((a, b) => {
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

  const handleViewEvent = async (eventId: string) => {
    const event = mockEvents.find(e => e.id === eventId);
    if (event) {
      // Reload số người tham gia từ API để đảm bảo dữ liệu mới nhất
      try {
        const attendeesCount = await orderService.getAttendeesCountByEventId(eventId);
        const updatedEvent = { ...event, attendees: attendeesCount };
        setSelectedEvent(updatedEvent);
        setShowDetailsModal(true);
        
        // Cập nhật lại trong mockEvents để đồng bộ
        setMockEvents(prev => prev.map(e => e.id === eventId ? updatedEvent : e));
      } catch (error) {
        console.error('Error loading attendees count:', error);
        // Nếu lỗi, vẫn hiển thị modal với dữ liệu cũ
        setSelectedEvent(event);
        setShowDetailsModal(true);
      }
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

  // Handler để gửi yêu cầu rút tiền
  const handleRequestWithdrawal = async (eventId: string, eventName: string) => {
    try {
      setWithdrawalLoading(prev => ({ ...prev, [eventId]: true }));

      // Kiểm tra trạng thái settlement
      const settlementStatus = await organizerWithdrawalApi.checkSettlementStatus(eventId);
      
      if (settlementStatus.isSettled) {
        setToast({
          message: 'Sự kiện này đã được phân chia doanh thu rồi.',
          type: 'info',
          isVisible: true
        });
        setWithdrawalLoading(prev => ({ ...prev, [eventId]: false }));
        setWithdrawalStatus(prev => ({ ...prev, [eventId]: 'settled' }));
        setTimeout(() => setToast(null), 3000);
        return;
      }

      if (settlementStatus.organizerShare <= 0) {
        setToast({
          message: 'Sự kiện này chưa có doanh thu để rút tiền.',
          type: 'info',
          isVisible: true
        });
        setWithdrawalLoading(prev => ({ ...prev, [eventId]: false }));
        setTimeout(() => setToast(null), 3000);
        return;
      }

      // Gửi yêu cầu rút tiền
      const result = await organizerWithdrawalApi.requestWithdrawal(
        eventId,
        eventName,
        settlementStatus.organizerShare
      );

      if (result.success) {
        setToast({
          message: 'Gửi yêu cầu rút tiền thành công! Admin sẽ xem xét và duyệt yêu cầu của bạn.',
          type: 'success',
          isVisible: true
        });
        setWithdrawalStatus(prev => ({ ...prev, [eventId]: 'pending' }));
        setTimeout(() => setToast(null), 5000);
      }
    } catch (error: any) {
      console.error('Error requesting withdrawal:', error);
      setToast({
        message: error.message || 'Không thể gửi yêu cầu rút tiền. Vui lòng thử lại.',
        type: 'error',
        isVisible: true
      });
      setTimeout(() => setToast(null), 5000);
    } finally {
      setWithdrawalLoading(prev => ({ ...prev, [eventId]: false }));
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
            onClick={async () => {
              setStatusFilter(filter.id);
              // Update URL query params
              const newSearchParams = new URLSearchParams(searchParams);
              newSearchParams.set('status', filter.id);
              setSearchParams(newSearchParams);
              
              // Force reload from API when switching to "ended" tab to get latest rejected events
              if (filter.id === "ended") {
                try {
                  console.log('🔄 [MyEventsPage] Reloading events for "ended" tab...');
                  const apiEvents = await getOrganizerEvents();
                  
                  // Lấy số lượng attendees cho tất cả events
                  const eventIds = apiEvents.map((apiEvent: any) => {
                    const event = apiEvent.event || apiEvent;
                    return event._id || event.id;
                  }).filter((id: string) => id) as string[];
                  
                  // Gọi API để lấy số lượng attendees cho tất cả events cùng lúc
                  const attendeesMap = await orderService.getAttendeesCountByEventIds(eventIds);
                  
                  const mappedEvents: Event[] = apiEvents.map((apiEvent: any) => {
                    const event = apiEvent.event || apiEvent;
                    const approval = apiEvent.approval;
                    const approvalStatus = approval?.status || apiEvent.status || undefined;
                    
                    const startTime = event.startTime ? new Date(event.startTime) : null;
                    const endTime = event.endTime ? new Date(event.endTime) : null;
                    const status = getEventTimeStatus(
                      startTime,
                      endTime,
                      event.isPublished || false,
                      approvalStatus
                    );
                    const finalStatus = approvalStatus === "rejected" ? "ended" : status;
                    
                    const date = formatDateWithoutTimezone(event.startTime);
                    const time = formatTimeWithoutTimezone(event.startTime);
                    
                    let location = '';
                    if (event.venue && typeof event.venue === 'object' && event.venue.name) {
                      location = event.venue.name;
                    } else if (event.customVenue) {
                      const parts: string[] = [];
                      if (event.customVenue.street) parts.push(event.customVenue.street);
                      if (typeof event.customVenue.ward === 'object' && event.customVenue.ward.name) {
                        parts.push(event.customVenue.ward.name);
                      } else if (event.customVenue.ward) {
                        parts.push(event.customVenue.ward);
                      }
                      if (typeof event.customVenue.district === 'object' && event.customVenue.district.name) {
                        parts.push(event.customVenue.district.name);
                      } else if (event.customVenue.district) {
                        parts.push(event.customVenue.district);
                      }
                      if (typeof event.customVenue.province === 'object' && event.customVenue.province.name) {
                        parts.push(event.customVenue.province.name);
                      } else if (event.customVenue.province) {
                        parts.push(event.customVenue.province);
                      }
                      location = parts.join(', ');
                    } else if (typeof event.venue === 'string') {
                      location = event.venue;
                    }
                    
                    const category = event.eventType && typeof event.eventType === 'object' 
                      ? event.eventType.name || '' 
                      : '';
                    
                    const price = event.ticketTypes && event.ticketTypes.length > 0
                      ? event.ticketTypes[0].price || 0
                      : 0;
                    
                    const eventId = event._id || event.id || '';
                    const attendeesCount = attendeesMap.get(eventId) || 0;
                    
                    return {
                      id: eventId,
                      title: event.name || '',
                      date,
                      time,
                      location,
                      image: event.coverImage || event.eventImage || '',
                      status: finalStatus,
                      category,
                      description: event.description || '',
                      price,
                      attendees: attendeesCount, // ✅ Lấy từ orders API
                      updatedAt: event.updatedAt || event.createdAt || new Date().toISOString(),
                      startTime: event.startTime ? new Date(event.startTime).toISOString() : undefined,
                      endTime: event.endTime ? new Date(event.endTime).toISOString() : undefined,
                      approvalStatus: approvalStatus,
                    } as Event;
                  });
                  
                  const localStorageEvents = loadEventsFromStorage();
                  const mergedEvents: Event[] = [];
                  const apiEventIds = new Set(mappedEvents.map(e => e.id));
                  
                  mergedEvents.push(...mappedEvents);
                  localStorageEvents.forEach((localEvent: Event) => {
                    if (!apiEventIds.has(localEvent.id)) {
                      // Only keep drafts that are not in API (they haven't been submitted yet)
                      if (localEvent.status === "draft") {
                        mergedEvents.push(localEvent);
                      }
                      // If it's not a draft and not in API, it was deleted - don't add it
                    } else {
                      const apiEvent = mappedEvents.find(e => e.id === localEvent.id);
                      if (apiEvent) {
                        const updatedLocalEvents = localStorageEvents.map(e => 
                          e.id === apiEvent.id ? apiEvent : e
                        );
                        saveEventsToStorage(updatedLocalEvents);
                      }
                    }
                  });
                  
                  // Clean up localStorage: remove events that are not in API and not drafts
                  const eventsToKeep = mergedEvents.filter(e => 
                    apiEventIds.has(e.id) || e.status === "draft"
                  );
                  saveEventsToStorage(eventsToKeep);
                  
                  console.log('✅ [MyEventsPage] Reloaded events for "ended" tab:', {
                    total: mergedEvents.length,
                    rejected: mergedEvents.filter(e => e.approvalStatus === "rejected").length,
                    rejectedEvents: mergedEvents.filter(e => e.approvalStatus === "rejected").map(e => ({
                      id: e.id,
                      title: e.title
                    }))
                  });
                  
                  setMockEvents(mergedEvents);
                } catch (error) {
                  console.error('❌ [MyEventsPage] Error reloading events for "ended" tab:', error);
                }
              }
            }}
          >
            {filter.label}
          </button>
        ))}
      </div>


      {/* Calendar View for "Sắp tới" (upcoming) - includes both upcoming and ongoing events */}
      {statusFilter === "upcoming" && (
        <div className="calendar-view-container">
          <EventCalendar
            events={filteredEvents}
            onEventClick={(event) => handleViewEvent(event.id)}
          />
        </div>
      )}

      {/* Events List for "Đã kết thúc", "Chờ duyệt", "Nháp" - Design giống Vé của tôi */}
      {statusFilter !== "upcoming" && hasEvents && (
        <div className="events-list">
          {filteredEvents.map((event) => (
            <div key={event.id} className="event-card">
              {/* Event Card Header - Status Badge */}
              <div className="event-card-header">
                <div className="header-left-section">
                  {event.approvalStatus === "rejected" ? (
                    <div className="rejected-badge">
                      Không được duyệt
                    </div>
                  ) : (
                    <div className={`event-status-badge status-${event.status}`}>
                      {getStatusLabel(event.status)}
                    </div>
                  )}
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
                {(event.status === "ended" || event.status === "past") && (
                  <>
                    {/* Chỉ hiển thị nút nếu chưa được settle */}
                    {!withdrawalStatus[event.id] || withdrawalStatus[event.id] !== 'settled' ? (
                      <button 
                        className="event-action-btn withdrawal" 
                        onClick={() => handleRequestWithdrawal(event.id, event.title)}
                        disabled={withdrawalLoading[event.id] || withdrawalStatus[event.id] === 'pending'}
                        style={{
                          backgroundColor: withdrawalStatus[event.id] === 'pending' ? '#6b7280' : '#f59e0b',
                          color: '#fff',
                          cursor: withdrawalLoading[event.id] || withdrawalStatus[event.id] === 'pending' ? 'not-allowed' : 'pointer',
                          opacity: withdrawalLoading[event.id] ? 0.7 : 1,
                        }}
                      >
                        {withdrawalLoading[event.id] ? (
                          <>
                            <Settings size={16} className="spinning" />
                            Đang gửi...
                          </>
                        ) : withdrawalStatus[event.id] === 'pending' ? (
                          <>
                            <Settings size={16} />
                            Đã gửi yêu cầu
                          </>
                        ) : (
                          <>
                            <Settings size={16} />
                            Yêu cầu rút tiền
                          </>
                        )}
                      </button>
                    ) : null}
                    <button className="event-action-btn view" onClick={() => handleViewEvent(event.id)}>
                      <Eye size={16} />
                      Xem chi tiết
                    </button>
                  </>
                )}
                {event.status === "ongoing" && (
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
            <button className="modal-close-btn" onClick={handleCloseDetailsModal}>
              <X size={24} />
            </button>
            <div className="modal-body">
              <div className="modal-body-content">
                <div className="modal-body-left">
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
                </div>
                {selectedEvent.image && (
                  <div className="modal-body-right">
                    <div className="detail-section image-section">
                      <h3 className="detail-section-title">Hình ảnh</h3>
                      <div className="event-image-display">
                        <img src={selectedEvent.image} alt={selectedEvent.title} className="event-detail-image" />
                      </div>
                    </div>
                  </div>
                )}
              </div>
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

      {/* Toast Notification */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          isVisible={toast.isVisible}
          onClose={() => setToast(null)}
        />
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
