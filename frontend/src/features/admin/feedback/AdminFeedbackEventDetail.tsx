import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { FaSearch, FaTimes, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import './AdminFeedback.scss';

interface Review {
  _id: string;
  userId: {
    _id: string;
    name: string;
    email: string;
    avatar?: string;
  };
  eventId: string;
  comment: string;
  tags?: string[];
  images?: string[];
  createdAt: string;
  replyStatus?: 'replied' | 'pending';
}

interface Event {
  _id: string;
  name: string;
  description?: string;
  image?: string;
}

// Mock data cho events
const mockEvents: { [key: string]: Event } = {
  '1': {
    _id: '1',
    name: 'Đêm Nhạc Acoustic: Mùa Thu Hà Nội',
    description: 'Đêm nhạc acoustic đầy cảm xúc',
    image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800'
  },
  '2': {
    _id: '2',
    name: 'Tech Summit 2025',
    description: 'Hội nghị công nghệ hàng đầu',
    image: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800'
  },
  '3': {
    _id: '3',
    name: 'Workshop Design Thinking',
    description: 'Workshop về tư duy thiết kế',
    image: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800'
  },
  '4': {
    _id: '4',
    name: 'Festival Ẩm Thực Việt Nam',
    description: 'Lễ hội ẩm thực truyền thống',
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800'
  },
  '5': {
    _id: '5',
    name: 'Hội Thảo Khởi Nghiệp',
    description: 'Hội thảo về khởi nghiệp',
    image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800'
  },
  '6': {
    _id: '6',
    name: 'Triển Lãm Nghệ Thuật Đương Đại',
    description: 'Triển lãm nghệ thuật hiện đại',
    image: 'https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=800'
  },
  '7': {
    _id: '7',
    name: 'Chạy Bộ Vì Môi Trường',
    description: 'Sự kiện chạy bộ gây quỹ',
    image: 'https://images.unsplash.com/photo-1571008887538-b36bb32f4571?w=800'
  },
  '8': {
    _id: '8',
    name: 'Concert Rock Night',
    description: 'Đêm nhạc rock sôi động',
    image: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800'
  },
  '9': {
    _id: '9',
    name: 'Hội Chợ Việc Làm IT',
    description: 'Hội chợ tuyển dụng IT',
    image: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=800'
  },
  '10': {
    _id: '10',
    name: 'Lễ Hội Văn Hóa Dân Gian',
    description: 'Lễ hội văn hóa truyền thống',
    image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800'
  },
  '11': {
    _id: '11',
    name: 'Seminar Marketing Digital',
    description: 'Hội thảo về marketing số',
    image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800'
  },
  '12': {
    _id: '12',
    name: 'Cuộc Thi Hackathon',
    description: 'Cuộc thi lập trình',
    image: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800'
  }
};

// Mock data cho reviews theo từng eventId
const mockReviewsByEvent: { [key: string]: Review[] } = {
  '1': [
    {
      _id: 'r1-1',
      userId: {
        _id: 'u1',
        name: 'Phạm Minh Tuấn',
        email: 'tuan@example.com',
        avatar: 'https://i.pravatar.cc/150?img=12'
      },
      eventId: '1',
      comment: 'Chương trình tổ chức rất chuyên nghiệp, âm thanh ánh sáng tuyệt vời. Check-in nhanh gọn, không phải chờ đợi lâu.',
      tags: ['#ÂmThanhTuyệtVời', '#MãnNhãn'],
      images: [
        'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800',
        'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800'
      ],
      createdAt: '2025-11-21T10:00:00Z',
      replyStatus: 'pending'
    },
    {
      _id: 'r1-2',
      userId: {
        _id: 'u2',
        name: 'Nguyễn Thị Lan',
        email: 'lan@example.com',
        avatar: 'https://i.pravatar.cc/150?img=5'
      },
      eventId: '1',
      comment: 'Không gian rất đẹp, nhạc hay. Mong có thêm nhiều sự kiện như vậy!',
      tags: ['#KhôngGianĐẹp'],
      images: [],
      createdAt: '2025-11-21T14:30:00Z',
      replyStatus: 'replied'
    }
  ],
  '2': [
    {
      _id: 'r2-1',
      userId: {
        _id: 'u3',
        name: 'Trần Văn Đức',
        email: 'duc@example.com',
        avatar: 'https://i.pravatar.cc/150?img=15'
      },
      eventId: '2',
      comment: 'Nội dung diễn giả chia sẻ rất hay. Tuy nhiên phần tea-break hơi ít món, mong BTC cải thiện lần sau.',
      tags: ['#SẽThamGiaLầnNữa'],
      images: ['https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800'],
      createdAt: '2025-11-19T09:00:00Z',
      replyStatus: 'pending'
    }
  ],
  '3': [
    {
      _id: 'r3-1',
      userId: {
        _id: 'u4',
        name: 'Lê Thị Mai',
        email: 'mai@example.com',
        avatar: 'https://i.pravatar.cc/150?img=20'
      },
      eventId: '3',
      comment: 'Workshop rất bổ ích, học được nhiều kiến thức mới về design thinking.',
      tags: ['#BổÍch', '#HọcHỏi'],
      images: ['https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800'],
      createdAt: '2025-11-16T15:00:00Z',
      replyStatus: 'replied'
    }
  ],
  '4': [
    {
      _id: 'r4-1',
      userId: {
        _id: 'u5',
        name: 'Hoàng Văn Nam',
        email: 'nam@example.com',
        avatar: 'https://i.pravatar.cc/150?img=25'
      },
      eventId: '4',
      comment: 'Ẩm thực rất đa dạng và ngon. Giá cả hợp lý, không gian đẹp.',
      tags: ['#Ngon', '#ĐaDạng'],
      images: [
        'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800',
        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800'
      ],
      createdAt: '2025-11-11T12:00:00Z',
      replyStatus: 'pending'
    }
  ],
  '5': [
    {
      _id: 'r5-1',
      userId: {
        _id: 'u6',
        name: 'Vũ Thị Hoa',
        email: 'hoa@example.com',
        avatar: 'https://i.pravatar.cc/150?img=30'
      },
      eventId: '5',
      comment: 'Hội thảo cung cấp nhiều thông tin hữu ích cho người khởi nghiệp.',
      tags: ['#HữuÍch'],
      images: [],
      createdAt: '2025-11-09T10:00:00Z',
      replyStatus: 'replied'
    }
  ],
  '6': [
    {
      _id: 'r6-1',
      userId: {
        _id: 'u7',
        name: 'Đỗ Văn Hùng',
        email: 'hung@example.com',
        avatar: 'https://i.pravatar.cc/150?img=35'
      },
      eventId: '6',
      comment: 'Triển lãm rất ấn tượng, các tác phẩm nghệ thuật đương đại rất đẹp.',
      tags: ['#ẤnTượng', '#NghệThuật'],
      images: ['https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=800'],
      createdAt: '2025-11-06T11:00:00Z',
      replyStatus: 'pending'
    }
  ],
  '7': [
    {
      _id: 'r7-1',
      userId: {
        _id: 'u8',
        name: 'Bùi Thị Linh',
        email: 'linh@example.com',
        avatar: 'https://i.pravatar.cc/150?img=40'
      },
      eventId: '7',
      comment: 'Sự kiện chạy bộ rất ý nghĩa, vừa rèn luyện sức khỏe vừa góp phần bảo vệ môi trường.',
      tags: ['#ÝNghĩa', '#SứcKhỏe'],
      images: ['https://images.unsplash.com/photo-1571008887538-b36bb32f4571?w=800'],
      createdAt: '2025-11-04T07:00:00Z',
      replyStatus: 'replied'
    }
  ],
  '8': [
    {
      _id: 'r8-1',
      userId: {
        _id: 'u9',
        name: 'Phan Văn Long',
        email: 'long@example.com',
        avatar: 'https://i.pravatar.cc/150?img=45'
      },
      eventId: '8',
      comment: 'Concert rock rất sôi động, ban nhạc biểu diễn xuất sắc!',
      tags: ['#SôiĐộng', '#XuấtSắc'],
      images: [
        'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800',
        'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800'
      ],
      createdAt: '2025-10-31T20:00:00Z',
      replyStatus: 'pending'
    }
  ],
  '9': [
    {
      _id: 'r9-1',
      userId: {
        _id: 'u10',
        name: 'Ngô Thị Hương',
        email: 'huong@example.com',
        avatar: 'https://i.pravatar.cc/150?img=50'
      },
      eventId: '9',
      comment: 'Hội chợ việc làm có nhiều công ty tốt, cơ hội việc làm đa dạng.',
      tags: ['#CơHội'],
      images: [],
      createdAt: '2025-10-29T09:00:00Z',
      replyStatus: 'replied'
    }
  ],
  '10': [
    {
      _id: 'r10-1',
      userId: {
        _id: 'u11',
        name: 'Lý Văn Quang',
        email: 'quang@example.com',
        avatar: 'https://i.pravatar.cc/150?img=55'
      },
      eventId: '10',
      comment: 'Lễ hội văn hóa rất đặc sắc, giúp hiểu thêm về văn hóa dân gian Việt Nam.',
      tags: ['#ĐặcSắc', '#VănHóa'],
      images: ['https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800'],
      createdAt: '2025-10-26T14:00:00Z',
      replyStatus: 'pending'
    }
  ],
  '11': [
    {
      _id: 'r11-1',
      userId: {
        _id: 'u12',
        name: 'Đinh Thị Nga',
        email: 'nga@example.com',
        avatar: 'https://i.pravatar.cc/150?img=60'
      },
      eventId: '11',
      comment: 'Seminar marketing digital cung cấp nhiều case study thực tế và hữu ích.',
      tags: ['#CaseStudy', '#ThựcTế'],
      images: [],
      createdAt: '2025-10-23T13:00:00Z',
      replyStatus: 'replied'
    }
  ],
  '12': [
    {
      _id: 'r12-1',
      userId: {
        _id: 'u13',
        name: 'Cao Văn Thành',
        email: 'thanh@example.com',
        avatar: 'https://i.pravatar.cc/150?img=65'
      },
      eventId: '12',
      comment: 'Hackathon rất thú vị, học được nhiều kỹ năng lập trình và teamwork.',
      tags: ['#ThúVị', '#Teamwork'],
      images: ['https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800'],
      createdAt: '2025-10-21T18:00:00Z',
      replyStatus: 'pending'
    }
  ]
};

const AdminFeedbackEventDetail: React.FC = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [enlargedImage, setEnlargedImage] = useState<{ url: string; index: number; allImages: string[] } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;

  useEffect(() => {
    if (!eventId) return;

    // Sử dụng mock data thay vì API
    setLoading(true);
    
    // Lấy thông tin event từ mock data
    const eventData = mockEvents[eventId];
    if (eventData) {
      setEvent(eventData);
    }

    // Lấy reviews từ mock data
    const eventReviews = mockReviewsByEvent[eventId] || [];
    setReviews(eventReviews);
    
    setLoading(false);
  }, [eventId]);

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

  const filteredReviews = reviews.filter((review) => {
    const comment = review.comment || '';
    const userName = review.userId?.name || '';
    const tags = review.tags?.join(' ') || '';
    return comment.toLowerCase().includes(searchTerm.toLowerCase()) ||
           userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
           tags.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const sortedReviews = [...filteredReviews].sort((a, b) => {
    const dateA = new Date(a.createdAt).getTime();
    const dateB = new Date(b.createdAt).getTime();
    return dateB - dateA; // Mới nhất trước
  });

  // Pagination
  const totalReviews = sortedReviews.length;
  const totalPages = Math.max(1, Math.ceil(totalReviews / PAGE_SIZE));
  const pageStart = totalReviews === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const pageEnd = totalReviews === 0 ? 0 : Math.min(totalReviews, currentPage * PAGE_SIZE);
  const paginatedReviews = sortedReviews.slice(pageStart - 1, pageEnd);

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

  // Reset to page 1 when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // Calculate stats for this event
  const pendingReplies = reviews.filter(r => r.replyStatus === 'pending').length;

  if (loading) {
    return (
      <div className="admin-feedback-container">
        <div className="loading-state">
          <p>Đang tải đánh giá...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-feedback-container">
      <AdminPageHeader 
        title={event ? `Đánh giá: ${event.name}` : 'Đánh giá'}
        showBackButton={true}
        backTo="/admin/feedback"
      />

      {/* Stats Cards - Thống kê nhanh */}
      <div className="stats-overview">
        <div className="stat-card">
          <div className="stat-info">
            <span className="label">Tổng lượt đánh giá</span>
            <span className="number">{totalReviews.toLocaleString()}</span>
          </div>
          <div className="icon-wrapper blue">
            <div className="bar-icon">📊</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <span className="label">Chưa phản hồi</span>
            <span className="number pending">{pendingReplies}</span>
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
          
          <div className="filters">
            <div className="search-box">
              <FaSearch className="icon" />
              <input 
                type="text" 
                placeholder="Tìm kiếm đánh giá..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>

        {sortedReviews.length === 0 ? (
          <div className="empty-state">
            <p>Chưa có đánh giá nào cho sự kiện này</p>
          </div>
        ) : (
          <>
            <div className="reviews-list">
              {paginatedReviews.map((review) => {
              const userName = review.userId?.name || 'Người dùng ẩn danh';
              const userAvatar = review.userId?.avatar || 'https://i.pravatar.cc/150?img=12';
              const reviewDate = new Date(review.createdAt).toLocaleDateString('vi-VN');

              return (
                <div key={review._id} className="review-item">
                  <div className="user-avatar">
                    <img src={userAvatar} alt={userName} />
                  </div>
                  
                  <div className="review-content">
                    <div className="review-header">
                      <div>
                        <h4 className="user-name">{userName}</h4>
                      </div>
                      <span className="review-date">{reviewDate}</span>
                    </div>

                    {/* Hashtags */}
                    {review.tags && review.tags.length > 0 && (
                      <div className="tags-row">
                        {review.tags.map((tag, idx) => (
                          <span key={idx} className="tag-badge">{tag}</span>
                        ))}
                      </div>
                    )}

                    {/* Comment */}
                    {review.comment && (
                      <p className="comment-text">{review.comment}</p>
                    )}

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
              );
              })}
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
          </>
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

export default AdminFeedbackEventDetail;

