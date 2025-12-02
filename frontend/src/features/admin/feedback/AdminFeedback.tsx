import React, { useState, useEffect } from 'react';
import { FaTimes, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import './AdminFeedback.scss';

interface Review {
  id: number;
  user_name: string;
  avatar: string;
  event_name: string;
  date: string;
  content: string;
  tags?: string[];
  images?: string[];
  replyStatus: 'replied' | 'pending';
}

const PAGE_SIZE = 10;

const AdminFeedback: React.FC = () => {
  const [enlargedImage, setEnlargedImage] = useState<{ url: string; index: number; allImages: string[] } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalEvents, setTotalEvents] = useState<number>(0);
  
  const handleImageClick = (imageUrl: string, reviewImages: string[], imageIndex: number) => {
    setEnlargedImage({
      url: imageUrl,
      index: imageIndex,
      allImages: reviewImages
    });
  };

  const handleCloseImage = () => {
    setEnlargedImage(null);
  };

  const handleNextImage = () => {
    if (enlargedImage && enlargedImage.allImages.length > 0) {
      const nextIndex = (enlargedImage.index + 1) % enlargedImage.allImages.length;
      setEnlargedImage({
        ...enlargedImage,
        url: enlargedImage.allImages[nextIndex],
        index: nextIndex
      });
    }
  };

  const handlePrevImage = () => {
    if (enlargedImage && enlargedImage.allImages.length > 0) {
      const prevIndex = (enlargedImage.index - 1 + enlargedImage.allImages.length) % enlargedImage.allImages.length;
      setEnlargedImage({
        ...enlargedImage,
        url: enlargedImage.allImages[prevIndex],
        index: prevIndex
      });
    }
  };

  // Mock data - không kết nối API
  useEffect(() => {
    // Sử dụng mock data thay vì API
    setTotalEvents(125);
  }, []);

  // Close on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && enlargedImage) {
        handleCloseImage();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [enlargedImage]);

  // Mock Data
  const [reviews] = useState<Review[]>([
    {
      id: 1,
      user_name: "Phạm Minh Tuấn",
      avatar: "https://i.pravatar.cc/150?img=12",
      event_name: "Đêm Nhạc Acoustic: Mùa Thu Hà Nội",
      date: "20/11/2025",
      content: "Chương trình tổ chức rất chuyên nghiệp, âm thanh ánh sáng tuyệt vời. Check-in nhanh gọn, không phải chờ đợi lâu.",
      tags: ['#ÂmThanhTuyệtVời', '#MãnNhãn'],
      images: [
        'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800',
        'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800',
        'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800'
      ],
      replyStatus: 'pending'
    },
    {
      id: 2,
      user_name: "Nguyễn Thùy Linh",
      avatar: "https://i.pravatar.cc/150?img=5",
      event_name: "Tech Summit 2025",
      date: "18/11/2025",
      content: "Nội dung diễn giả chia sẻ rất hay. Tuy nhiên phần tea-break hơi ít món, mong BTC cải thiện lần sau.",
      tags: ['#SẽThamGiaLầnNữa'],
      images: [
        'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800',
        'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800'
      ],
      replyStatus: 'replied'
    },
    {
      id: 3,
      user_name: "Trần Văn Ba",
      avatar: "https://i.pravatar.cc/150?img=3",
      event_name: "Triển lãm Nghệ thuật Đương đại",
      date: "15/11/2025",
      content: "Không gian trưng bày đẹp, ánh sáng tốt. Vé vào cửa hợp lý.",
      tags: ['#MãnNhãn'],
      images: [
        'https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=800'
      ],
      replyStatus: 'replied'
    }
  ]);

  // Pagination
  const totalReviews = reviews.length;
  const totalPages = Math.max(1, Math.ceil(totalReviews / PAGE_SIZE));
  const pageStart = totalReviews === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const pageEnd = totalReviews === 0 ? 0 : Math.min(totalReviews, currentPage * PAGE_SIZE);
  const paginatedReviews = reviews.slice(pageStart - 1, pageEnd);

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

  return (
    <div className="admin-feedback-container">
      <AdminPageHeader 
        title="Đánh giá"
        showBackButton={true}
        backTo="/admin/feedback"
      />

      {/* Stats Cards - Thống kê nhanh */}
      <div className="stats-overview">
        <div className="stat-card">
          <div className="stat-info">
            <span className="label">Tổng sự kiện</span>
            <span className="number">{totalEvents.toLocaleString()}</span>
          </div>
          <div className="icon-wrapper yellow">
            <div className="star-icon">⭐</div>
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
            <div className="msg-icon">🗯️</div>
          </div>
        </div>
      </div>

      {/* Main Content - Danh sách Review */}
      <div className="reviews-panel">
        <div className="panel-header">
          <h3 className="panel-title">Tất cả đánh giá</h3>
        </div>

        <div className="reviews-list">
          {paginatedReviews.map((review) => (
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

                {/* Hashtags */}
                {review.tags && review.tags.length > 0 && (
                  <div className="tags-row">
                    {review.tags.map((tag, idx) => (
                      <span key={idx} className="tag-badge">{tag}</span>
                    ))}
                  </div>
                )}

                <p className="comment-text">{review.content}</p>

                {/* Images */}
                {review.images && review.images.length > 0 && (
                  <div className="review-images">
                    {review.images.map((image, idx) => (
                      <img 
                        key={idx} 
                        src={image} 
                        alt={`Review ${idx + 1}`}
                        onClick={() => handleImageClick(image, review.images || [], idx)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {totalReviews > 0 && (
          <div className="pagination-controls">
            <div className="pagination-info">
              <span>Tổng: {totalReviews} — Trang {currentPage} / {totalPages}</span>
            </div>
            <div className="pagination-buttons">
              <button
                className="pagination-btn"
                onClick={goToPreviousPage}
                disabled={currentPage === 1}
              >
                Trước
              </button>
              <button
                className="pagination-btn"
                onClick={goToNextPage}
                disabled={currentPage === totalPages}
              >
                Tiếp
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Image Lightbox Modal */}
      {enlargedImage && (
        <div className="image-lightbox" onClick={handleCloseImage}>
          <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
            <button className="lightbox-close" onClick={handleCloseImage}>
              <FaTimes />
            </button>
            
            {enlargedImage.allImages.length > 1 && (
              <>
                <button 
                  className="lightbox-nav lightbox-prev" 
                  onClick={handlePrevImage}
                  aria-label="Ảnh trước"
                >
                  <FaChevronLeft />
                </button>
                <button 
                  className="lightbox-nav lightbox-next" 
                  onClick={handleNextImage}
                  aria-label="Ảnh sau"
                >
                  <FaChevronRight />
                </button>
                <div className="lightbox-counter">
                  {enlargedImage.index + 1} / {enlargedImage.allImages.length}
                </div>
              </>
            )}
            
            <img 
              src={enlargedImage.url} 
              alt="Enlarged review"
              className="lightbox-image"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminFeedback;