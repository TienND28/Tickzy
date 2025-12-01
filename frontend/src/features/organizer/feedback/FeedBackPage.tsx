import React, { useState, useEffect, useMemo } from 'react';
import { 
  Star, 
  Search, 
  Filter, 
  ChevronDown,
  BarChart3,
  MessageCircle,
  MoreHorizontal
} from 'lucide-react';
import './FeedBackPage.scss';

// --- Interface Mock ---
interface FeedbackItem {
  id: string;
  eventName: string;
  userName: string;
  userAvatar?: string;
  rating: number; // 1 đến 5
  comment: string;
  createdAt: string;
  isReplied: boolean;
}

const FeedbackPage: React.FC = () => {
  // --- Mock Data ---
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    // Giả lập gọi API
    setTimeout(() => {
      setFeedbacks([
        {
          id: '1',
          eventName: 'Đêm Nhạc Acoustic Mùa Thu Hà Nội',
          userName: 'Phạm Minh Tuấn',
          userAvatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=100&h=100&fit=crop',
          rating: 5,
          comment: 'Chương trình tổ chức rất chuyên nghiệp, âm thanh ánh sáng tuyệt vời. Check-in nhanh gọn, không phải chờ đợi lâu.',
          createdAt: '2025-11-20T10:30:00Z',
          isReplied: true
        },
        {
          id: '2',
          eventName: 'Tech Summit 2025',
          userName: 'Nguyễn Thùy Linh',
          userAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop',
          rating: 4,
          comment: 'Nội dung diễn giả chia sẻ rất hay. Tuy nhiên phần tea-break hơi ít món, mong BTC cải thiện lần sau.',
          createdAt: '2025-11-18T15:45:00Z',
          isReplied: false
        },
        {
          id: '3',
          eventName: 'Triển lãm Nghệ thuật Đương đại',
          userName: 'Trần Văn Ba',
          userAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop',
          rating: 5,
          comment: 'Không gian trưng bày đẹp, ánh sáng tốt. Vé vào cửa hợp lý.',
          createdAt: '2025-11-15T09:00:00Z',
          isReplied: false
        },
        {
          id: '4',
          eventName: 'Workshop: React Advanced',
          userName: 'Lê Thị Tư',
          rating: 3,
          comment: 'Kiến thức hơi khó so với người mới, cần ghi rõ yêu cầu đầu vào hơn.',
          createdAt: '2025-11-10T09:00:00Z',
          isReplied: true
        },
      ]);
      setIsLoading(false);
    }, 500);
  }, []);

  // Filter logic đơn giản
  const filteredFeedbacks = useMemo(() => {
    return feedbacks.filter(item => 
      item.eventName.toLowerCase().includes(searchTerm.toLowerCase()) || 
      item.userName.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [feedbacks, searchTerm]);

  const renderStars = (rating: number) => {
    return [...Array(5)].map((_, index) => (
      <Star 
        key={index} 
        size={14} 
        className={index < rating ? "star-filled" : "star-empty"} 
        fill={index < rating ? "#f59e0b" : "#e5e7eb"} // Màu vàng cam chuẩn
        strokeWidth={0}
      />
    ));
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      day: '2-digit', month: '2-digit', year: 'numeric'
    });
  };

  return (
    <div className="feedback-page-modern">
      {/* Title */}
      <h1 className="page-title">Đánh giá & Phản hồi</h1>

      {/* Stats Cards - Hàng thống kê */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-content">
            <span className="stat-label">Đánh giá trung bình</span>
            <div className="stat-number-wrapper">
              <span className="stat-number">4.8</span>
              <div className="stat-stars">
                {[1,2,3,4,5].map(i => <Star key={i} size={14} fill="#f59e0b" strokeWidth={0} />)}
              </div>
            </div>
          </div>
          <div className="stat-icon icon-yellow">
            <Star size={24} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-content">
            <span className="stat-label">Tổng lượt đánh giá</span>
            <span className="stat-number">1,258</span>
          </div>
          <div className="stat-icon icon-blue">
            <BarChart3 size={24} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-content">
            <span className="stat-label">Chưa phản hồi</span>
            <span className="stat-number text-red">24</span>
          </div>
          <div className="stat-icon icon-red">
            <MessageCircle size={24} />
          </div>
        </div>
      </div>

      {/* Main Content Box */}
      <div className="main-content-box">
        {/* Toolbar Header */}
        <div className="content-header">
          <h2 className="section-title">Tất cả đánh giá</h2>
          <div className="toolbar-actions">
            <div className="search-input">
              <Search size={18} />
              <input 
                type="text" 
                placeholder="Tìm kiếm đánh giá..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button className="btn-filter">
              <Filter size={16} /> Lọc
            </button>
            <button className="btn-sort">
              Mới nhất <ChevronDown size={16} />
            </button>
          </div>
        </div>

        {/* List Content */}
        <div className="feedback-list">
          {isLoading ? (
            <div className="loading-text">Đang tải dữ liệu...</div>
          ) : (
            <>
              {filteredFeedbacks.map(item => (
                <div key={item.id} className="feedback-item">
                  {/* Avatar */}
                  <div className="item-avatar">
                    {item.userAvatar ? (
                      <img src={item.userAvatar} alt={item.userName} />
                    ) : (
                      <div className="avatar-placeholder">{item.userName.charAt(0)}</div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="item-content">
                    <div className="item-header">
                      <h3 className="user-name">{item.userName}</h3>
                      <span className="event-name">Sự kiện: {item.eventName}</span>
                    </div>
                    <div className="item-rating">
                      {renderStars(item.rating)}
                    </div>
                    <p className="item-comment">{item.comment}</p>
                    {item.isReplied && <span className="reply-badge">Đã phản hồi</span>}
                  </div>

                  {/* Meta / Action */}
                  <div className="item-meta">
                    <span className="date">{formatDate(item.createdAt)}</span>
                    <button className="btn-more">
                      <MoreHorizontal size={20} />
                    </button>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        {/* Footer Load More */}
        <div className="content-footer">
          <button className="btn-load-more">Xem thêm đánh giá</button>
        </div>
      </div>
    </div>
  );
};

export default FeedbackPage;