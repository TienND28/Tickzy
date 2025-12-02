import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import './AdminFeedback.scss';

interface Event {
  id: string;
  name: string;
  image: string;
  startTime: string;
  endTime: string;
  feedbackCount: number;
  organizer: string;
}

const PAGE_SIZE = 10;

const AdminFeedbackOverview: React.FC = () => {
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Mock data - không kết nối API
  // Lưu ý: Một nhà tổ chức có thể tổ chức nhiều sự kiện
  const [events] = useState<Event[]>([
    {
      id: '1',
      name: 'Đêm Nhạc Acoustic: Mùa Thu Hà Nội',
      image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800',
      startTime: '2025-11-20T19:00:00',
      endTime: '2025-11-20T22:00:00',
      feedbackCount: 24,
      organizer: 'Công ty Tổ chức Sự kiện Hà Nội'
    },
    {
      id: '2',
      name: 'Tech Summit 2025',
      image: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800',
      startTime: '2025-11-18T09:00:00',
      endTime: '2025-11-18T17:00:00',
      feedbackCount: 18,
      organizer: 'Hiệp hội Công nghệ Việt Nam'
    },
    {
      id: '3',
      name: 'Workshop Design Thinking',
      image: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800',
      startTime: '2025-11-15T14:00:00',
      endTime: '2025-11-15T17:00:00',
      feedbackCount: 12,
      organizer: 'Hiệp hội Công nghệ Việt Nam' // Trùng với sự kiện 2
    },
    {
      id: '4',
      name: 'Festival Ẩm Thực Việt Nam',
      image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800',
      startTime: '2025-11-10T10:00:00',
      endTime: '2025-11-10T20:00:00',
      feedbackCount: 35,
      organizer: 'Hiệp hội Ẩm thực Việt Nam'
    },
    {
      id: '5',
      name: 'Hội Thảo Khởi Nghiệp',
      image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800',
      startTime: '2025-11-08T08:00:00',
      endTime: '2025-11-08T12:00:00',
      feedbackCount: 15,
      organizer: 'Trung tâm Hỗ trợ Khởi nghiệp'
    },
    {
      id: '6',
      name: 'Triển Lãm Nghệ Thuật Đương Đại',
      image: 'https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=800',
      startTime: '2025-11-05T09:00:00',
      endTime: '2025-11-05T18:00:00',
      feedbackCount: 28,
      organizer: 'Bảo tàng Nghệ thuật Đương đại'
    },
    {
      id: '7',
      name: 'Chạy Bộ Vì Môi Trường',
      image: 'https://images.unsplash.com/photo-1571008887538-b36bb32f4571?w=800',
      startTime: '2025-11-03T06:00:00',
      endTime: '2025-11-03T10:00:00',
      feedbackCount: 42,
      organizer: 'Tổ chức Bảo vệ Môi trường'
    },
    {
      id: '8',
      name: 'Concert Rock Night',
      image: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800',
      startTime: '2025-10-30T19:30:00',
      endTime: '2025-10-30T23:00:00',
      feedbackCount: 31,
      organizer: 'Công ty Tổ chức Sự kiện Hà Nội' // Trùng với sự kiện 1
    },
    {
      id: '9',
      name: 'Hội Chợ Việc Làm IT',
      image: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=800',
      startTime: '2025-10-28T08:00:00',
      endTime: '2025-10-28T17:00:00',
      feedbackCount: 19,
      organizer: 'Hiệp hội Công nghệ Việt Nam' // Trùng với sự kiện 2 và 3
    },
    {
      id: '10',
      name: 'Lễ Hội Văn Hóa Dân Gian',
      image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800',
      startTime: '2025-10-25T10:00:00',
      endTime: '2025-10-25T22:00:00',
      feedbackCount: 27,
      organizer: 'Trung tâm Văn hóa Dân gian'
    },
    {
      id: '11',
      name: 'Seminar Marketing Digital',
      image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800',
      startTime: '2025-10-22T13:00:00',
      endTime: '2025-10-22T17:00:00',
      feedbackCount: 16,
      organizer: 'Hiệp hội Marketing Việt Nam'
    },
    {
      id: '12',
      name: 'Cuộc Thi Hackathon',
      image: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800',
      startTime: '2025-10-20T09:00:00',
      endTime: '2025-10-21T18:00:00',
      feedbackCount: 22,
      organizer: 'Hiệp hội Công nghệ Việt Nam' // Trùng với sự kiện 2, 3 và 9
    }
  ]);

  // Filter events based on search term
  const filteredEvents = events.filter((event) => {
    if (searchTerm === '') return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      event.name.toLowerCase().includes(searchLower) ||
      event.organizer.toLowerCase().includes(searchLower)
    );
  });

  const totalPages = Math.ceil(filteredEvents.length / PAGE_SIZE);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageEnd = pageStart + PAGE_SIZE;
  const paginatedEvents = filteredEvents.slice(pageStart, pageEnd);

  // Reset to page 1 when search term changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const handleEventClick = (eventId: string) => {
    navigate(`/admin/feedback/${eventId}`);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  return (
    <div className="admin-feedback-container">
      <AdminPageHeader 
        title="Đánh giá"
        showBackButton={false}
      />

      {/* Search Bar */}
      <div className="search-filter-wrapper">
        <div className="search-box">
          <span className="search-icon">
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder="Tìm kiếm sự kiện..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      <div className="feedback-content">
        <div className="reviews-panel">
          <div className="events-list">
            {paginatedEvents.map((event) => (
              <div
                key={event.id}
                className="event-item"
                onClick={() => handleEventClick(event.id)}
              >
                <div className="event-image">
                  <img src={event.image} alt={event.name} />
                </div>
                <div className="event-info">
                  <h3 className="event-name">{event.name}</h3>
                  <div className="event-organizer">
                    <span className="organizer-label">Nhà tổ chức:</span>
                    <span className="organizer-name">{event.organizer}</span>
                  </div>
                  <div className="event-meta">
                    <span className="event-date">
                      {formatDate(event.startTime)} - {formatDate(event.endTime)}
                    </span>
                    <span className="feedback-count">
                      {event.feedbackCount} đánh giá
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredEvents.length > 0 && (
            <div className="pagination-controls">
              <div className="pagination-info">
                <span>Tổng: {filteredEvents.length} — Trang {currentPage} / {totalPages}</span>
              </div>
              <div className="pagination-buttons">
                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                >
                  Trước
                </button>
                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                >
                  Tiếp
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminFeedbackOverview;

