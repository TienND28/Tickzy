import React, { useState, useRef } from "react";
import { Star, Upload, X, Award, Tag, Circle } from "lucide-react";
import "./ReviewPage.scss";

interface ReviewableEvent {
  id: string;
  eventName: string;
  eventDate: string;
  eventImage: string;
  location: string;
  endDate: string; // Ngày kết thúc sự kiện
  hasReviewed: boolean; // Đã đánh giá chưa
}

interface ReviewForm {
  overallRating: number;
  qualityRating: number;
  valueRating: number;
  serviceRating: number;
  tags: string[];
  reviewText: string;
  images: File[];
  imagePreviews: string[];
}

const ReviewPage: React.FC = () => {
  const [selectedEvent, setSelectedEvent] = useState<ReviewableEvent | null>(null);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [giftReward, setGiftReward] = useState<{ points: number; coins: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Mock data - Sự kiện đã tham gia và có thể đánh giá (đã kết thúc)
  const reviewableEvents: ReviewableEvent[] = [
    {
      id: "EV001",
      eventName: "Lễ hội âm nhạc Hà Nội 2025",
      eventDate: "15/03/2025",
      eventImage: "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=600&h=400&fit=crop",
      location: "Nhà hát lớn Hà Nội",
      endDate: "2025-03-15", // Đã kết thúc
      hasReviewed: false,
    },
    {
      id: "EV002",
      eventName: "Workshop Marketing Digital",
      eventDate: "22/02/2025",
      eventImage: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&h=400&fit=crop",
      location: "Trung tâm Hội nghị Quốc gia",
      endDate: "2025-02-22", // Đã kết thúc
      hasReviewed: true, // Đã đánh giá rồi
    },
  ];

  const [reviewForm, setReviewForm] = useState<ReviewForm>({
    overallRating: 0,
    qualityRating: 0,
    valueRating: 0,
    serviceRating: 0,
    tags: [],
    reviewText: "",
    images: [],
    imagePreviews: [],
  });

  const availableTags = [
    "Đáng giá",
    "Tổ chức tốt",
    "Âm thanh hay",
    "Vị trí đẹp",
    "Dịch vụ tuyệt vời",
    "Nội dung hấp dẫn",
    "Giá cả hợp lý",
  ];

  const handleSelectEvent = (event: ReviewableEvent) => {
    if (event.hasReviewed) {
      alert("Bạn đã đánh giá sự kiện này rồi!");
      return;
    }
    setSelectedEvent(event);
    // Reset form
    setReviewForm({
      overallRating: 0,
      qualityRating: 0,
      valueRating: 0,
      serviceRating: 0,
      tags: [],
      reviewText: "",
      images: [],
      imagePreviews: [],
    });
  };

  const handleRatingChange = (type: keyof ReviewForm, value: number) => {
    setReviewForm((prev) => ({
      ...prev,
      [type]: value,
    }));
  };

  const handleTagToggle = (tag: string) => {
    setReviewForm((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter((t) => t !== tag)
        : [...prev.tags, tag],
    }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newImages = files.slice(0, 5 - reviewForm.images.length);
    
    if (reviewForm.images.length + newImages.length > 5) {
      alert("Tối đa 5 ảnh!");
      return;
    }

    const newPreviews = newImages.map((file) => URL.createObjectURL(file));

    setReviewForm((prev) => ({
      ...prev,
      images: [...prev.images, ...newImages],
      imagePreviews: [...prev.imagePreviews, ...newPreviews],
    }));
  };

  const handleRemoveImage = (index: number) => {
    setReviewForm((prev) => {
      URL.revokeObjectURL(prev.imagePreviews[index]);
      return {
        ...prev,
        images: prev.images.filter((_, i) => i !== index),
        imagePreviews: prev.imagePreviews.filter((_, i) => i !== index),
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (reviewForm.overallRating === 0) {
      alert("Vui lòng đánh giá tổng thể!");
      return;
    }

    // Simulate API call
    setTimeout(() => {
      // Tính điểm ngẫu nhiên (50-200 điểm)
      const points = Math.floor(Math.random() * 151) + 50; // 50-200 điểm
      // Tính số đồng xu: 1.000 điểm = 1.000 đồng (1 điểm = 1 đồng)
      const coins = points; // Số đồng xu = số điểm
      setGiftReward({ points, coins });
      setShowGiftModal(true);
      
      // Reset form
      setReviewForm({
        overallRating: 0,
        qualityRating: 0,
        valueRating: 0,
        serviceRating: 0,
        tags: [],
        reviewText: "",
        images: [],
        imagePreviews: [],
      });
      setSelectedEvent(null);
    }, 1000);
  };

  const handleCloseGiftModal = () => {
    setShowGiftModal(false);
    setGiftReward(null);
  };

  const renderStars = (
    rating: number,
    onRatingChange: (value: number) => void,
    label: string
  ) => {
    return (
      <div className="rating-group">
        <label className="rating-label">{label}</label>
        <div className="stars-container">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              className="star-button"
              onClick={() => onRatingChange(value)}
            >
              <Star
                size={28}
                fill={rating >= value ? "#fbbf24" : "none"}
                color={rating >= value ? "#fbbf24" : "#d1d5db"}
              />
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="review-page">
      {!selectedEvent ? (
        // Danh sách sự kiện có thể đánh giá
        <div className="review-events-list">
          <div className="page-header">
            <h1 className="page-title">
              Đánh Giá Sự Kiện
            </h1>
            <p className="page-subtitle">
              Chia sẻ trải nghiệm của bạn để nhận quà bí ẩn và tích điểm
            </p>
          </div>

          {reviewableEvents.length === 0 ? (
            <div className="empty-state">
              <Star size={64} />
              <p>Bạn chưa có sự kiện nào để đánh giá</p>
            </div>
          ) : (
            <div className="events-grid">
              {reviewableEvents.map((event) => (
                <div
                  key={event.id}
                  className={`event-card ${event.hasReviewed ? "reviewed" : ""}`}
                  onClick={() => handleSelectEvent(event)}
                >
                  <div className="event-image">
                    <img 
                      src={event.eventImage} 
                      alt={event.eventName}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = `https://via.placeholder.com/400x250/667eea/FFFFFF?text=${encodeURIComponent(event.eventName)}`;
                      }}
                    />
                    {event.hasReviewed && (
                      <div className="reviewed-badge">
                        <Award size={20} />
                        <span>Đã đánh giá</span>
                      </div>
                    )}
                  </div>
                  <div className="event-info">
                    <h3 className="event-name">{event.eventName}</h3>
                    <p className="event-date">{event.eventDate}</p>
                    <p className="event-location">{event.location}</p>
                    {!event.hasReviewed && (
                      <button className="review-btn">
                        <Star size={18} />
                        Đánh giá ngay
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        // Form đánh giá
        <div className="review-form-container">
          <button className="back-btn" onClick={() => setSelectedEvent(null)}>
            ← Quay lại
          </button>
          
          <div className="review-form-layout">
            {/* Bên trái: Hình ảnh sự kiện */}
            <div className="event-preview-section">
              <div className="event-preview">
                <img 
                  src={selectedEvent.eventImage} 
                  alt={selectedEvent.eventName}
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = `https://via.placeholder.com/400x300/667eea/FFFFFF?text=${encodeURIComponent(selectedEvent.eventName)}`;
                  }}
                />
                <div className="event-info">
                  <h2>{selectedEvent.eventName}</h2>
                  <p className="event-date">{selectedEvent.eventDate}</p>
                  <p className="event-location">{selectedEvent.location}</p>
                </div>
              </div>
            </div>

            {/* Bên phải: Form đánh giá */}
            <div className="form-section-wrapper">
              <form className="review-form" onSubmit={handleSubmit}>
            {/* Rating Sections */}
            <div className="form-section">
              <h3 className="section-title">Đánh giá của bạn</h3>
              
              {renderStars(
                reviewForm.overallRating,
                (value) => handleRatingChange("overallRating", value),
                "Tổng thể *"
              )}
              
              {renderStars(
                reviewForm.qualityRating,
                (value) => handleRatingChange("qualityRating", value),
                "Chất lượng"
              )}
              
              {renderStars(
                reviewForm.valueRating,
                (value) => handleRatingChange("valueRating", value),
                "Giá trị"
              )}
              
              {renderStars(
                reviewForm.serviceRating,
                (value) => handleRatingChange("serviceRating", value),
                "Dịch vụ"
              )}
            </div>

            {/* Tags */}
            <div className="form-section">
              <h3 className="section-title">
                <Tag size={20} />
                Tags nhanh
              </h3>
              <div className="tags-container">
                {availableTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`tag-button ${reviewForm.tags.includes(tag) ? "active" : ""}`}
                    onClick={() => handleTagToggle(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Image Upload */}
            <div className="form-section">
              <h3 className="section-title">
                <Upload size={20} />
                Ảnh từ sự kiện (tối đa 5 ảnh)
              </h3>
              <div className="images-upload">
                {reviewForm.imagePreviews.map((preview, index) => (
                  <div key={index} className="image-preview">
                    <img src={preview} alt={`Preview ${index + 1}`} />
                    <button
                      type="button"
                      className="remove-image"
                      onClick={() => handleRemoveImage(index)}
                    >
                      <X size={18} />
                    </button>
                  </div>
                ))}
                {reviewForm.imagePreviews.length < 5 && (
                  <div
                    className="upload-placeholder"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={32} />
                    <span>Thêm ảnh</span>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  style={{ display: "none" }}
                />
              </div>
            </div>

            {/* Review Text */}
            <div className="form-section">
              <h3 className="section-title">Nội dung đánh giá (tùy chọn)</h3>
              <textarea
                className="review-textarea"
                placeholder="Chia sẻ chi tiết về trải nghiệm của bạn..."
                value={reviewForm.reviewText}
                onChange={(e) =>
                  setReviewForm((prev) => ({ ...prev, reviewText: e.target.value }))
                }
                rows={6}
                maxLength={1000}
              />
              <div className="character-count">
                {reviewForm.reviewText.length}/1000 ký tự
              </div>
            </div>

            {/* Submit Button */}
            <div className="form-actions">
              <button type="submit" className="submit-button" disabled={reviewForm.overallRating === 0}>
                <Star size={20} />
                Gửi đánh giá
              </button>
            </div>
          </form>
            </div>
          </div>
        </div>
      )}

      {/* Gift Modal */}
      {showGiftModal && giftReward && (
        <div className="gift-modal-overlay" onClick={handleCloseGiftModal}>
          <div className="gift-modal" onClick={(e) => e.stopPropagation()}>
            <div className="gift-animation">
              <div className="coins-container">
                {Array.from({ length: Math.min(Math.ceil(giftReward.coins / 10), 15) }).map((_, index) => (
                  <Circle
                    key={index}
                    size={35}
                    className="coin-icon"
                    style={{
                      animationDelay: `${index * 0.08}s`,
                    }}
                  />
                ))}
              </div>
              <div className="confetti"></div>
            </div>
            <h2>Cảm ơn bạn!</h2>
            <p className="reward-message">
              Bạn đã nhận được: <strong>{giftReward.points.toLocaleString("vi-VN")} điểm</strong>
            </p>
            <p className="reward-equivalent">
              (Tương đương {giftReward.coins.toLocaleString("vi-VN")} đồng)
            </p>
            <button className="close-gift-btn" onClick={handleCloseGiftModal}>
              Tuyệt vời!
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReviewPage;
