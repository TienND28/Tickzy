import React, { useState } from 'react';
import { FaStar, FaSearch, FaFilter, FaReply, FaFlag } from 'react-icons/fa';
import './AdminFeedback.scss'; // Đã đổi import file scss

interface Review {
  id: number;
  user_name: string;
  avatar: string;
  event_name: string;
  rating: number;
  date: string;
  content: string;
  replyStatus: 'replied' | 'pending';
}

const AdminFeedback: React.FC = () => {
  // Mock Data
  const [reviews] = useState<Review[]>([
    {
      id: 1,
      user_name: "Phạm Minh Tuấn",
      avatar: "https://i.pravatar.cc/150?img=12",
      event_name: "Đêm Nhạc Acoustic: Mùa Thu Hà Nội",
      rating: 5,
      date: "20/11/2025",
      content: "Chương trình tổ chức rất chuyên nghiệp, âm thanh ánh sáng tuyệt vời. Check-in nhanh gọn, không phải chờ đợi lâu.",
      replyStatus: 'pending'
    },
    {
      id: 2,
      user_name: "Nguyễn Thùy Linh",
      avatar: "https://i.pravatar.cc/150?img=5",
      event_name: "Tech Summit 2025",
      rating: 4,
      date: "18/11/2025",
      content: "Nội dung diễn giả chia sẻ rất hay. Tuy nhiên phần tea-break hơi ít món, mong BTC cải thiện lần sau.",
      replyStatus: 'replied'
    },
    {
      id: 3,
      user_name: "Trần Văn Ba",
      avatar: "https://i.pravatar.cc/150?img=3",
      event_name: "Triển lãm Nghệ thuật Đương đại",
      rating: 5,
      date: "15/11/2025",
      content: "Không gian trưng bày đẹp, ánh sáng tốt. Vé vào cửa hợp lý.",
      replyStatus: 'replied'
    }
  ]);

  return (
    <div className="admin-feedback-container"> {/* Đã đổi class name */}
      <div className="page-header">
        <h2 className="page-title">Đánh giá & Phản hồi</h2>
      </div>

      {/* Stats Cards - Thống kê nhanh */}
      <div className="stats-overview">
        <div className="stat-card">
          <div className="stat-info">
            <span className="label">Đánh giá trung bình</span>
            <div className="value-row">
              <span className="number">4.8</span>
              <div className="stars">
                {[...Array(5)].map((_, i) => <FaStar key={i} className="star-icon filled" />)}
              </div>
            </div>
          </div>
          <div className="icon-wrapper yellow">
            <FaStar />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <span className="label">Tổng lượt đánh giá</span>
            <span className="number">1,258</span>
          </div>
          <div className="icon-wrapper blue">
            <div className="bar-icon">📊</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <span className="label">Chưa phản hồi</span>
            <span className="number pending">24</span>
          </div>
          <div className="icon-wrapper red">
            <div className="msg-icon">💬</div>
          </div>
        </div>
      </div>

      {/* Main Content - Danh sách Review */}
      <div className="reviews-panel">
        <div className="panel-header">
          <h3 className="panel-title">Tất cả đánh giá</h3>
          
          <div className="filters">
            <div className="search-box">
              <FaSearch className="icon" />
              <input type="text" placeholder="Tìm kiếm đánh giá..." />
            </div>
            
            <button className="filter-btn">
              <FaFilter /> Lọc
            </button>
            
            <select className="sort-select">
              <option>Mới nhất</option>
              <option>Cũ nhất</option>
              <option>Đánh giá thấp nhất</option>
            </select>
          </div>
        </div>

        <div className="reviews-list">
          {reviews.map((review) => (
            <div key={review.id} className="review-item">
              <div className="user-avatar">
                <img src={review.avatar} alt={review.user_name} />
              </div>
              
              <div className="review-content">
                <div className="review-header">
                  <div>
                    <h4 className="user-name">{review.user_name}</h4>
                    <span className="event-tag">Sự kiện: {review.event_name}</span>
                  </div>
                  <span className="review-date">{review.date}</span>
                </div>

                <div className="rating-row">
                  {[...Array(5)].map((_, i) => (
                    <FaStar 
                      key={i} 
                      className={`star-small ${i < review.rating ? 'filled' : 'empty'}`} 
                    />
                  ))}
                </div>

                <p className="comment-text">{review.content}</p>

                <div className="action-row">
                  {review.replyStatus === 'replied' ? (
                     <span className="status-badge replied">Đã phản hồi</span>
                  ) : (
                    <button className="reply-btn">
                      <FaReply /> Trả lời
                    </button>
                  )}
                  
                  <button className="icon-btn" title="Báo cáo vi phạm">
                    <FaFlag />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        <div className="panel-footer">
          <button className="load-more-btn">Xem thêm đánh giá</button>
        </div>
      </div>
    </div>
  );
};

export default AdminFeedback;