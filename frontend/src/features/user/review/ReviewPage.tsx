import React, { useState, useRef, useMemo } from "react";
import { MessageSquare, Upload, X, CheckCircle, Tag, EyeOff, ArrowRight, Sparkles, Building2, AlertCircle, Loader2 } from "lucide-react";
import "./ReviewPage.scss";

interface ReviewableEvent {
  id: string;
  eventName: string;
  eventDate: string;
  eventImage: string;
  location: string;
  endDate: string; // Ngày kết thúc sự kiện
  hasReviewed: boolean; // Đã feedback chưa
  organizerName: string; // Tên nhà tổ chức
  organizerLogo?: string; // Logo nhà tổ chức (optional)
}

interface FeedbackForm {
  tags: string[]; // Tags nhanh (có thể chọn nhiều)
  feedbackText: string;
  images: File[];
  imagePreviews: string[];
  isAnonymous: boolean;
}

const ReviewPage: React.FC = () => {
  const [selectedEvent, setSelectedEvent] = useState<ReviewableEvent | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showAlreadyReviewedModal, setShowAlreadyReviewedModal] = useState(false);
  const [alreadyReviewedEvent, setAlreadyReviewedEvent] = useState<ReviewableEvent | null>(null);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Mock data - Sự kiện đã tham gia và có thể feedback (đã kết thúc)
  const reviewableEvents: ReviewableEvent[] = useMemo(() => [
    {
      id: "EV001",
      eventName: "Lễ hội âm nhạc Hà Nội 2025",
      eventDate: "15/03/2025",
      eventImage: "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=600&h=400&fit=crop",
      location: "Nhà hát lớn Hà Nội",
      endDate: "2025-03-15", // Đã kết thúc
      hasReviewed: false,
      organizerName: "Công ty Tổ chức Sự kiện ABC",
      organizerLogo: "https://via.placeholder.com/40/667eea/FFFFFF?text=ABC",
    },
    {
      id: "EV002",
      eventName: "Workshop Marketing Digital",
      eventDate: "22/02/2025",
      eventImage: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&h=400&fit=crop",
      location: "Trung tâm Hội nghị Quốc gia",
      endDate: "2025-02-22", // Đã kết thúc
      hasReviewed: true, // Đã feedback rồi
      organizerName: "Viện Đào tạo Marketing Việt Nam",
      organizerLogo: "https://via.placeholder.com/40/10b981/FFFFFF?text=VM",
    },
  ], []);

  const [feedbackForm, setFeedbackForm] = useState<FeedbackForm>({
    tags: [],
    feedbackText: "",
    images: [],
    imagePreviews: [],
    isAnonymous: false,
  });

  // Tags nhanh để đánh giá
  const quickTags = [
    { id: "well-organized", label: "Tổ chức tốt" },
    { id: "good-sound", label: "Âm thanh hay" },
    { id: "nice-location", label: "Vị trí đẹp" },
    { id: "great-service", label: "Dịch vụ tuyệt vời" },
    { id: "interesting-content", label: "Nội dung hấp dẫn" },
    { id: "reasonable-price", label: "Giá cả hợp lý" },
  ];

  const handleSelectEvent = (event: ReviewableEvent) => {
    if (event.hasReviewed) {
      setAlreadyReviewedEvent(event);
      setShowAlreadyReviewedModal(true);
      return;
    }
    setSelectedEvent(event);
    // Reset form
    setFeedbackForm({
      tags: [],
      feedbackText: "",
      images: [],
      imagePreviews: [],
      isAnonymous: false,
    });
  };

  // Tìm sự kiện chưa feedback để gợi ý
  const getSuggestedEvent = (): ReviewableEvent | null => {
    return reviewableEvents.find((e) => !e.hasReviewed && e.id !== alreadyReviewedEvent?.id) || null;
  };

  const handleReviewSuggestedEvent = () => {
    const suggestedEvent = getSuggestedEvent();
    if (suggestedEvent) {
      setSelectedEvent(suggestedEvent);
      setShowAlreadyReviewedModal(false);
      setAlreadyReviewedEvent(null);
      // Reset form
      setFeedbackForm({
        tags: [],
        feedbackText: "",
        images: [],
        imagePreviews: [],
        isAnonymous: false,
      });
    }
  };

  const handleTagToggle = (tagId: string) => {
    setFeedbackForm((prev) => ({
      ...prev,
      tags: prev.tags.includes(tagId)
        ? prev.tags.filter((t) => t !== tagId)
        : [...prev.tags, tagId],
    }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newImages = files.slice(0, 5 - feedbackForm.images.length);
    
    if (feedbackForm.images.length + newImages.length > 5) {
      // Có thể thêm toast notification sau
      return;
    }

    const newPreviews = newImages.map((file) => URL.createObjectURL(file));

    setFeedbackForm((prev) => ({
      ...prev,
      images: [...prev.images, ...newImages],
      imagePreviews: [...prev.imagePreviews, ...newPreviews],
    }));
  };

  const handleRemoveImage = (index: number) => {
    setFeedbackForm((prev) => {
      URL.revokeObjectURL(prev.imagePreviews[index]);
      return {
        ...prev,
        images: prev.images.filter((_, i) => i !== index),
        imagePreviews: prev.imagePreviews.filter((_, i) => i !== index),
      };
    });
  };

  // Auto-resize textarea
  React.useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [feedbackForm.feedbackText]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    const trimmedText = feedbackForm.feedbackText.trim();
    
    if (trimmedText.length < 50) {
      setErrorMessage("Vui lòng nhập ít nhất 50 ký tự để mô tả chi tiết!");
      setShowErrorModal(true);
      return;
    }

    if (trimmedText.length > 2000) {
      setErrorMessage("Feedback không được vượt quá 2000 ký tự!");
      setShowErrorModal(true);
      return;
    }

    setIsSubmitting(true);

    // Simulate API call
    setTimeout(() => {
      console.log("Feedback submitted:", {
        eventId: selectedEvent?.id,
        tags: feedbackForm.tags,
        feedbackText: feedbackForm.feedbackText,
        isAnonymous: feedbackForm.isAnonymous,
        imagesCount: feedbackForm.images.length,
      });

      setIsSubmitting(false);
      setShowSuccessModal(true);
      
      // Reset form
      setFeedbackForm({
        tags: [],
        feedbackText: "",
        images: [],
        imagePreviews: [],
        isAnonymous: false,
      });
    }, 1500);
  };

  const handleCloseSuccessModal = () => {
    setShowSuccessModal(false);
    setSelectedEvent(null);
  };

  return (
    <div className="review-page">
      {!selectedEvent ? (
        // Danh sách sự kiện có thể feedback
        <div className="review-events-list">
          <div className="page-header">
            <div className="header-content">
              
              <div className="title-wrapper">
              <h1 className="page-title">
                  <Sparkles className="title-icon-inline" size={24} />
                  <span className="title-text">Gửi Feedback cho Tổ chức</span>
                </h1>
                <div className="title-underline" />
              </div>
              <p className="page-subtitle">
                Chia sẻ ý kiến của bạn để giúp tổ chức cải thiện các sự kiện tới
              </p>
              <div className="privacy-note">
                <EyeOff size={16} />
                <span>Feedback của bạn sẽ chỉ được gửi cho tổ chức, không hiển thị công khai</span>
              </div>
            </div>
          </div>

          {reviewableEvents.length === 0 ? (
            <div className="empty-state">
              <MessageSquare size={64} />
              <p>Bạn chưa có sự kiện nào để gửi feedback</p>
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
                    <div className="image-overlay" />
                    <img 
                      src={event.eventImage} 
                      alt={event.eventName}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = `https://via.placeholder.com/400x250/667eea/FFFFFF?text=${encodeURIComponent(event.eventName)}`;
                      }}
                    />
                    {!event.hasReviewed && (
                      <div className="pending-badge">
                        <Sparkles size={16} />
                        <span>Cần đánh giá </span>
                      </div>
                    )}
                    {event.hasReviewed && (
                      <div className="reviewed-badge">
                        <CheckCircle size={20} />
                        <span>Đã đánh giá </span>
                      </div>
                    )}
                  </div>
                  <div className="event-info">
                    <div className="event-meta">
                      <h3 className="event-name">{event.eventName}</h3>
                      <p className="event-organizer">
                        <Building2 size={16} className="organizer-icon" />
                        <span>{event.organizerName}</span>
                      </p>
                      <p className="event-date">
                        <span className="meta-icon">📅</span>
                        {event.eventDate}
                      </p>
                      <p className="event-location">
                        <span className="meta-icon">📍</span>
                        {event.location}
                      </p>
                    </div>
                    {!event.hasReviewed && (
                      <button className="review-btn">
                        <MessageSquare size={18} />
                        <span>Gửi đánh giá ngay</span>
                        <ArrowRight size={16} />
                      </button>
                    )}
                    {event.hasReviewed && (
                      <div className="completed-indicator">
                        <CheckCircle size={18} />
                        <span>Đã hoàn thành</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        // Form feedback
        <div className="review-form-container">
          <button className="back-btn" onClick={() => setSelectedEvent(null)}>
            ← Quay lại
          </button>
          
          <div className="review-form-layout">
            {/* Bên trái: Hình ảnh sự kiện + Tags nhanh */}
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
                  <p className="event-organizer">
                    <Building2 size={16} className="organizer-icon" />
                    <span>{selectedEvent.organizerName}</span>
                  </p>
                  <p className="event-date">{selectedEvent.eventDate}</p>
                  <p className="event-location">{selectedEvent.location}</p>
                </div>
              </div>
              
              {/* Tags nhanh - Dưới ảnh sự kiện */}
              <div className="quick-tags-section">
                <h3 className="tags-title">Tags nhanh </h3>
                <div className="quick-tags">
                  {quickTags.map((tag) => {
                    const isSelected = feedbackForm.tags.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        className={`quick-tag ${isSelected ? "active" : ""}`}
                        onClick={() => handleTagToggle(tag.id)}
                      >
                        <Tag size={14} />
                        <span>{tag.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bên phải: Form feedback */}
            <div className="form-section-wrapper">
              <form className="review-form" onSubmit={handleSubmit}>
                {/* Feedback Text */}
            <div className="form-section">
              <h3 className="section-title">
                    Nội dung đánh giá
              </h3>
                  <p className="section-description">
                    Mô tả chi tiết ý kiến của bạn (tối thiểu 50 ký tự)
                  </p>
                  <div className="textarea-wrapper">
                    <textarea
                      ref={textareaRef}
                      className={`review-textarea ${
                        feedbackForm.feedbackText.length > 0 && feedbackForm.feedbackText.length < 50
                          ? "error"
                          : feedbackForm.feedbackText.length >= 50
                          ? "valid"
                          : ""
                      }`}
                      placeholder="Ví dụ: Âm thanh rất hay, nhưng chỗ ngồi hơi chật. Nên có thêm khu vực nghỉ giữa giờ..."
                      value={feedbackForm.feedbackText}
                      onChange={(e) =>
                        setFeedbackForm((prev) => ({ ...prev, feedbackText: e.target.value }))
                      }
                      rows={8}
                      minLength={50}
                      maxLength={2000}
                      required
                    />
                    <div className="character-count-wrapper">
                      <div className="character-count">
                        <span className={feedbackForm.feedbackText.length < 50 ? "warning" : ""}>
                          {feedbackForm.feedbackText.length}
                        </span>
                        <span className="separator">/</span>
                        <span>2000</span>
                        <span className="unit">ký tự</span>
                      </div>
                      {feedbackForm.feedbackText.length > 0 && feedbackForm.feedbackText.length < 50 && (
                        <div className="validation-message error">
                          <AlertCircle size={14} />
                          <span>Cần thêm {50 - feedbackForm.feedbackText.length} ký tự nữa</span>
                        </div>
                      )}
                      {feedbackForm.feedbackText.length >= 50 && (
                        <div className="validation-message success">
                          <CheckCircle size={14} />
                          <span>Đã đủ độ dài yêu cầu</span>
                        </div>
                      )}
                    </div>
                  </div>
            </div>

            {/* Image Upload */}
            <div className="form-section">
              <h3 className="section-title">
                
                    Ảnh minh họa (tối đa 5 ảnh)
              </h3>
                  <p className="section-description">
                    Đính kèm ảnh để minh họa cho đánh giá của bạn
                  </p>
              <div className="images-upload">
                    {feedbackForm.imagePreviews.map((preview, index) => (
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
                    {feedbackForm.imagePreviews.length < 5 && (
                  <div
                    className="upload-placeholder"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={32} />
                    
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

                {/* Anonymous Toggle */}
            <div className="form-section">
                  <div className="anonymous-toggle-wrapper">
                    <div className="toggle-header">
                      <EyeOff size={18} className="toggle-icon" />
                      <div className="toggle-text">
                        <span className="toggle-label">
                          Gửi đánh giá ẩn danh
                        </span>
                        <span className="toggle-description">
                          Tổ chức sẽ không biết bạn là ai
                        </span>
                      </div>
                    </div>
                    <label className="toggle-switch">
                      <input
                        type="checkbox"
                        checked={feedbackForm.isAnonymous}
                        onChange={(e) =>
                          setFeedbackForm((prev) => ({ ...prev, isAnonymous: e.target.checked }))
                        }
                      />
                      <span className="toggle-slider"></span>
                    </label>
                  </div>
                </div>

                

            {/* Submit Button */}
            <div className="form-actions">
                  <button 
                    type="submit" 
                    className={`submit-button ${isSubmitting ? "submitting" : ""}`}
                    disabled={feedbackForm.feedbackText.trim().length < 50 || isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={20} className="spinner" />
                        <span>Đang gửi...</span>
                      </>
                    ) : (
                      <>
                        <MessageSquare size={20} />
                        <span>Gửi đánh giá </span>
                      </>
                    )}
              </button>
            </div>
          </form>
            </div>
          </div>
        </div>
      )}

      {/* Error Modal */}
      {showErrorModal && (
        <div className="gift-modal-overlay" onClick={() => setShowErrorModal(false)}>
          <div className="gift-modal error-modal" onClick={(e) => e.stopPropagation()}>
            <div className="info-animation">
              <AlertCircle size={56} style={{ color: "#ef4444" }} />
            </div>
            <h2>Lỗi xác thực</h2>
            <p className="reward-message">{errorMessage}</p>
            <div className="modal-actions">
              <button 
                className="close-gift-btn" 
                onClick={() => setShowErrorModal(false)}
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Already Reviewed Modal */}
      {showAlreadyReviewedModal && alreadyReviewedEvent && (
        <div className="gift-modal-overlay" onClick={() => setShowAlreadyReviewedModal(false)}>
          <div className="gift-modal already-reviewed-modal" onClick={(e) => e.stopPropagation()}>
            <div className="info-animation">
              <CheckCircle size={56} style={{ color: "#10b981" }} />
            </div>
            <h2>Đã gửi feedback</h2>
            <p className="reward-message">
              Bạn đã gửi feedback cho sự kiện <strong>"{alreadyReviewedEvent.eventName}"</strong> rồi.
            </p>
            
            {getSuggestedEvent() ? (
              <>
                <div className="suggested-event-section">
                  <p className="suggested-title">Bạn có muốn gửi feedback cho sự kiện khác không?</p>
                  <div className="suggested-event-card">
                    <img 
                      src={getSuggestedEvent()!.eventImage} 
                      alt={getSuggestedEvent()!.eventName}
                      className="suggested-event-image"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = `https://via.placeholder.com/200x120/667eea/FFFFFF?text=${encodeURIComponent(getSuggestedEvent()!.eventName)}`;
                      }}
                    />
                    <div className="suggested-event-content">
                      <h4>{getSuggestedEvent()!.eventName}</h4>
                      <div className="suggested-event-meta">
                        <span className="meta-item">{getSuggestedEvent()!.eventDate}</span>
                        <span className="meta-separator">•</span>
                        <span className="meta-item">{getSuggestedEvent()!.location}</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="modal-actions">
                  <button 
                    className="suggested-event-btn" 
                    onClick={handleReviewSuggestedEvent}
                  >
                    <MessageSquare size={18} />
                    Gửi feedback cho sự kiện này
                    <ArrowRight size={18} />
                  </button>
                  <button 
                    className="close-gift-btn secondary" 
                    onClick={() => {
                      setShowAlreadyReviewedModal(false);
                      setAlreadyReviewedEvent(null);
                    }}
                  >
                    Để sau
                  </button>
                </div>
              </>
            ) : (
              <div className="no-more-events">
                <p className="reward-equivalent">
                  Hiện tại bạn đã gửi feedback cho tất cả các sự kiện rồi.
                </p>
                <p className="thank-you-note">
                  Cảm ơn bạn đã dành thời gian chia sẻ ý kiến!
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="gift-modal-overlay" onClick={handleCloseSuccessModal}>
          <div className="gift-modal" onClick={(e) => e.stopPropagation()}>
            <div className="success-animation">
              <CheckCircle size={64} style={{ color: "#10b981" }} />
            </div>
            <h2>Cảm ơn bạn!</h2>
            <p className="reward-message">
              Feedback của bạn đã được gửi thành công
            </p>
            <p className="reward-equivalent">
              Tổ chức sẽ xem xét và sử dụng ý kiến của bạn để cải thiện các sự kiện tới.
            </p>
            <button className="close-gift-btn" onClick={handleCloseSuccessModal}>
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReviewPage;
