import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, PieChart, BarChart3, Receipt, CheckCircle, Edit, Clock, Megaphone } from 'lucide-react';
import { Event, getOrganizerEventById } from '../../../services/eventService';
import SummaryContent from './SummaryContent';
import AnalysisContent from './AnalysisContent';
import OrderList from './OrderList';
import CheckIn from './CheckIn';
import './EventManagementPage.scss';

const EventManagementPage: React.FC = () => {
  const navigate = useNavigate();
  const { eventId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const menuParam = searchParams.get('menu') || 'summary';
  const [activeMenu, setActiveMenu] = useState<'summary' | 'analysis' | 'orders' | 'checkin'>(
    (menuParam === 'summary' || menuParam === 'analysis' || menuParam === 'orders' || menuParam === 'checkin') 
      ? menuParam 
      : 'summary'
  );
  const [eventData, setEventData] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvent = async () => {
      if (!eventId) {
        setLoading(false);
        return;
      }

      try {
        // Ưu tiên lấy từ backend để luôn đồng bộ DB
        const event = await getOrganizerEventById(eventId);
        setEventData(event);
      } catch (error) {
        console.error('Error fetching event from backend, fallback to localStorage:', error);
        try {
          const localEvents: Event[] = JSON.parse(localStorage.getItem('myEvents') || '[]');
          const localEvent = localEvents.find(e => (e as any)._id === eventId || (e as any).id === eventId);
          if (localEvent) {
            setEventData(localEvent);
          }
        } catch (storageError) {
          console.error('Error reading local events:', storageError);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [eventId]);

  // Update activeMenu when menu param changes
  useEffect(() => {
    const menuParam = searchParams.get('menu') || 'summary';
    if (menuParam === 'summary' || menuParam === 'analysis' || menuParam === 'orders' || menuParam === 'checkin') {
      setActiveMenu(menuParam);
    }
  }, [searchParams]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const timeStr = date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    const dateStr = date.toLocaleDateString('vi-VN', { 
      weekday: 'long', 
      day: '2-digit', 
      month: 'long', 
      year: 'numeric' 
    });
    return `${timeStr}, ${dateStr}`;
  };

  // Format venue location từ object hoặc string
  const formatVenue = (eventData: Event | null): string => {
    if (!eventData) return 'Chưa có địa điểm';
    
    // Helper function để format customVenue object
    const formatCustomVenue = (venueObj: any): string => {
      if (!venueObj) return '';
      
      const parts: string[] = [];
      
      if (venueObj.street) parts.push(venueObj.street);
      if (venueObj.ward) {
        const wardName = typeof venueObj.ward === 'object' ? venueObj.ward.name : venueObj.ward;
        if (wardName) parts.push(wardName);
      }
      if (venueObj.district) {
        const districtName = typeof venueObj.district === 'object' ? venueObj.district.name : venueObj.district;
        if (districtName) parts.push(districtName);
      }
      if (venueObj.province) {
        const provinceName = typeof venueObj.province === 'object' ? venueObj.province.name : venueObj.province;
        if (provinceName) parts.push(provinceName);
      }
      
      return parts.length > 0 ? parts.join(', ') : '';
    };
    
    // Ưu tiên venue nếu có
    if (eventData.venue) {
      const venue = eventData.venue;
      
      // Nếu là string, trả về luôn
      if (typeof venue === 'string') {
        return venue;
      }
      
      // Nếu là object với name (venue đã populate)
      if (typeof venue === 'object' && venue.name) {
        return venue.name;
      }
      
      // Nếu venue là object với structure giống customVenue (có street, ward, district, province)
      if (typeof venue === 'object' && (venue.street || venue.province || venue.district || venue.ward)) {
        const formatted = formatCustomVenue(venue);
        if (formatted) return formatted;
      }
    }
    
    // Nếu không có venue, kiểm tra customVenue
    if ((eventData as any).customVenue) {
      const formatted = formatCustomVenue((eventData as any).customVenue);
      if (formatted) return formatted;
    }
    
    return 'Chưa có địa điểm';
  };

  return (
    <div className="event-management-page">
      {/* Sidebar */}
      <aside className="management-sidebar">
        <div className="sidebar-header">
          <button className="back-btn" onClick={() => navigate(-1)}>
            <ArrowLeft size={20} />
          </button>
          <h2 className="sidebar-title">Quản trị sự kiện</h2>
        </div>

        <nav className="sidebar-menu">
          <button
            type="button"
            className={`menu-item ${activeMenu === 'summary' ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              if (eventId) {
                navigate(`/dashboard/events/${eventId}/manage?menu=summary`, { replace: true });
                setActiveMenu('summary');
              }
            }}
          >
            <PieChart size={20} />
            <span>Tổng kết</span>
          </button>
          <button
            type="button"
            className={`menu-item ${activeMenu === 'analysis' ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              if (eventId) {
                navigate(`/dashboard/events/${eventId}/manage?menu=analysis`, { replace: true });
                setActiveMenu('analysis');
              }
            }}
          >
            <Megaphone size={20} />
            <span>Phân tích</span>
          </button>
          <button
            type="button"
            className={`menu-item ${activeMenu === 'orders' ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              if (eventId) {
                navigate(`/dashboard/events/${eventId}/manage?menu=orders`, { replace: true });
                setActiveMenu('orders');
              }
            }}
          >
            <Receipt size={20} />
            <span>Danh sách đơn hàng</span>
          </button>
          <button
            type="button"
            className={`menu-item ${activeMenu === 'checkin' ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              if (eventId) {
                navigate(`/dashboard/events/${eventId}/manage?menu=checkin`, { replace: true });
                setActiveMenu('checkin');
              }
            }}
          >
            <CheckCircle size={20} />
            <span>Check-in</span>
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <div className="main-content-wrapper">
        {/* Profile Card */}
        {loading ? (
          <div className="profile-card">
            <div className="loading-text">Đang tải...</div>
          </div>
        ) : (
          <div className="profile-card">
            <div className="profile-image">
              {eventData?.imageUrl ? (
                <img src={eventData.imageUrl} alt={eventData.title} />
              ) : (
                <img src="https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=200&h=200&fit=crop" alt="Profile" />
              )}
            </div>
            <div className="profile-info">
              <h3 className="profile-name">{eventData?.title || 'Nguyen Quang Thanh'}</h3>
              {eventData?.date && (
                <div className="profile-detail">
                  <Clock size={16} />
                  <span>{formatDate(eventData.date)}</span>
                </div>
              )}
              {formatVenue(eventData) !== 'Chưa có địa điểm' && (
                <div className="profile-detail">
                  <span className="profile-icon">📍</span>
                  <span>{formatVenue(eventData)}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Content Area */}
        <div className="content-area">
          {/* Content will be displayed here based on activeMenu */}
          {activeMenu === 'summary' && <SummaryContent eventData={eventData} />}
          {activeMenu === 'analysis' && <AnalysisContent eventData={eventData} />}
          {activeMenu === 'orders' && <OrderList />}
          {activeMenu === 'checkin' && <CheckIn />}
        </div>

        {/* Bottom Navigation */}
        <div className="bottom-navigation">
          <button
            type="button"
            className={`nav-btn ${activeMenu === 'summary' ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (eventId) {
                navigate(`/dashboard/events/${eventId}/manage?menu=summary`, { replace: true });
                setActiveMenu('summary');
              }
            }}
          >
            <PieChart size={20} />
            <span className="nav-label">Tổng kết</span>
          </button>
          <button
            type="button"
            className={`nav-btn ${activeMenu === 'analysis' ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (eventId) {
                navigate(`/dashboard/events/${eventId}/manage?menu=analysis`, { replace: true });
                setActiveMenu('analysis');
              }
            }}
          >
            <BarChart3 size={20} />
            <span className="nav-label">Phân tích</span>
          </button>
          <button
            type="button"
            className={`nav-btn ${activeMenu === 'orders' ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (eventId) {
                navigate(`/dashboard/events/${eventId}/manage?menu=orders`, { replace: true });
                setActiveMenu('orders');
              }
            }}
          >
            <Receipt size={20} />
            <span className="nav-label">Danh sách đơn hàng</span>
          </button>
          <button
            type="button"
            className={`nav-btn ${activeMenu === 'checkin' ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (eventId) {
                navigate(`/dashboard/events/${eventId}/manage?menu=checkin`, { replace: true });
                setActiveMenu('checkin');
              }
            }}
          >
            <CheckCircle size={20} />
            <span className="nav-label">Check-in</span>
          </button>
          <button 
            type="button"
            className="nav-btn"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (eventId) {
                navigate(`/dashboard/events/create?edit=${eventId}`);
              } else {
                console.error('Event ID is missing');
              }
            }}
          >
            <Edit size={20} />
            <span className="nav-label">Chỉnh sửa</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default EventManagementPage;

