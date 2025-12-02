import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import {
  Star,
  Loader2,
  X,
  Send,
  Calendar,
  MapPin,
  Image as ImageIcon,
  ArrowLeft,
} from 'lucide-react';
import { submitEventReview, getEventById } from '../../../../services/reviewService';
import Toast from '../../../../components/common/toast/Toast';
import './EventReviewDetailPage.scss';

// Types
export interface EventData {
  id: string;
  title: string;
  date: string;
  venue: string;
  cover: string;
  organizer: {
    name: string;
    logo: string;
  };
}

export interface ReviewFormData {
  overallRating?: number;
  soundQuality?: number;
  checkInExperience?: number;
  valueForMoney?: number;
  artistInteraction?: number;
  tags?: string[];
  text?: string;
  images?: File[];
  anonymous: boolean;
}

const reviewSchema = yup.object({
  overallRating: yup.number().min(1).max(5).optional(),
  soundQuality: yup.number().min(1).max(5).optional(),
  checkInExperience: yup.number().min(1).max(5).optional(),
  valueForMoney: yup.number().min(1).max(5).optional(),
  artistInteraction: yup.number().min(1).max(5).optional(),
  tags: yup.array().of(yup.string()).max(3).default([]),
  text: yup.string().default(''),
  anonymous: yup.boolean().default(false),
}).test('has-content', 'Vui lòng nhập góp ý hoặc chọn ít nhất một tag nhanh', function(value) {
  const hasText = value.text?.trim() && value.text.trim().length > 0;
  const hasTags = value.tags && value.tags.length > 0;
  return hasText || hasTags;
});

// Quick Tags
const quickTags = [
  '#ÂmThanhTuyệtVời',
  '#MãnNhãn',
  '#AnNinhKém',
  '#SẽThamGiaLầnNữa',
  '#QuáĐông',
  '#XếpHàngLâu',
];

// Star Rating Component
interface StarRatingProps {
  value: number;
  onChange: (value: number) => void;
  label: string;
}

const StarRating: React.FC<StarRatingProps> = ({ value, onChange, label }) => {
  return (
    <div className="star-rating-group">
      <label className="rating-label">{label}</label>
      <div className="star-rating">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            className={`star-btn ${value >= star ? 'active' : ''}`}
            onClick={() => onChange(star)}
            aria-label={`${star} sao`}
          >
            <Star size={32} fill={value >= star ? 'currentColor' : 'none'} />
          </button>
        ))}
      </div>
    </div>
  );
};

// Tag Selector Component
interface TagSelectorProps {
  value: string[];
  onChange: (tags: string[]) => void;
}

const TagSelector: React.FC<TagSelectorProps> = ({ value, onChange }) => {
  const handleTagToggle = (tag: string) => {
    if (value.includes(tag)) {
      onChange(value.filter((t) => t !== tag));
    } else {
      if (value.length < 3) {
        onChange([...value, tag]);
      }
    }
  };

  return (
    <div className="tag-selector">
      <div className="tag-list">
        {quickTags.map((tag) => (
          <button
            key={tag}
            type="button"
            className={`tag-chip ${value.includes(tag) ? 'selected' : ''}`}
            onClick={() => handleTagToggle(tag)}
            disabled={!value.includes(tag) && value.length >= 3}
          >
            {tag}
          </button>
        ))}
      </div>
      {value.length > 0 && (
        <p className="tag-count">Đã chọn: {value.length}/3</p>
      )}
    </div>
  );
};

const EventReviewDetailPage: React.FC = () => {
  const { id: eventId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [eventData, setEventData] = useState<EventData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error'; isVisible: boolean } | null>(null);
  const [uploadedImages, setUploadedImages] = useState<{ id: string; file: File; preview: string }[]>([]);
  const [textareaContent, setTextareaContent] = useState<string>('');
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load event data
  useEffect(() => {
    const loadEventData = async () => {
      if (!eventId) {
        setError('Event ID không hợp lệ');
        return;
      }

      try {
        setError(null);
        const event = await getEventById(eventId);
        setEventData(event);
      } catch (err: any) {
        console.error('Error loading event:', err);
        setError(err.message || 'Không thể tải thông tin sự kiện');
      }
    };

    loadEventData();
  }, [eventId]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
  } = useForm<ReviewFormData>({
    resolver: yupResolver(reviewSchema) as any,
    defaultValues: {
      overallRating: 0,
      soundQuality: 0,
      checkInExperience: 0,
      valueForMoney: 0,
      artistInteraction: 0,
      tags: [],
      text: '',
      images: [],
      anonymous: false,
    },
  });

  // Register text field and merge refs
  const { ref: registerRef, ...registerProps } = register('text');

  const watchedValues = watch();

  // Handle rating changes
  const handleOverallRatingChange = (value: number) => {
    setValue('overallRating', value);
  };

  const handleSoundQualityChange = (value: number) => {
    setValue('soundQuality', value);
  };

  const handleCheckInExperienceChange = (value: number) => {
    setValue('checkInExperience', value);
  };

  const handleValueForMoneyChange = (value: number) => {
    setValue('valueForMoney', value);
  };

  const handleArtistInteractionChange = (value: number) => {
    setValue('artistInteraction', value);
  };

  // Handle tag change
  const handleTagsChange = (tags: string[]) => {
    setValue('tags', tags);
  };

  // Handle image upload
  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) {
        setToast({
          message: 'Vui lòng chọn file ảnh',
          type: 'error',
          isVisible: true,
        });
        return;
      }

      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        setToast({
          message: 'Kích thước file không được vượt quá 10MB',
          type: 'error',
          isVisible: true,
        });
        return;
      }

      const id = `img-${Date.now()}-${Math.random()}`;
      const preview = URL.createObjectURL(file);
      
      setUploadedImages((prev) => [...prev, { id, file, preview }]);
      
      // Update form data
      const currentImages = watch('images') || [];
      setValue('images', [...currentImages, file]);
    });

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Handle remove image
  const handleRemoveImage = (imageId: string) => {
    setUploadedImages((prev) => {
      const imageToRemove = prev.find((img) => img.id === imageId);
      if (imageToRemove) {
        URL.revokeObjectURL(imageToRemove.preview);
      }
      const filtered = prev.filter((img) => img.id !== imageId);
      
      // Update form data with remaining images
      const remainingFiles = filtered.map((img) => img.file);
      setValue('images', remainingFiles);
      
      return filtered;
    });
  };

  // Handle textarea content change
  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setTextareaContent(value);
    setValue('text', value);
    
    // Auto-grow textarea
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        const scrollHeight = textareaRef.current.scrollHeight;
        const minHeight = 180; // min-height from CSS
        textareaRef.current.style.height = `${Math.max(minHeight, scrollHeight)}px`;
      }
    });
  };

  // Auto-grow function
  const adjustTextareaHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      const minHeight = 180;
      textareaRef.current.style.height = `${Math.max(minHeight, scrollHeight)}px`;
    }
  };

  // Auto-grow on mount and when images change
  useEffect(() => {
    adjustTextareaHeight();
  }, [uploadedImages, textareaContent]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      uploadedImages.forEach((img) => {
        URL.revokeObjectURL(img.preview);
      });
    };
  }, [uploadedImages]);

  // Handle form submit
  const onSubmit = async (data: ReviewFormData) => {
    // Validation rules:
    // 1. Có text trong ô góp ý → được gửi
    // 2. Có ảnh → được gửi
    // 3. Có tag nhanh → được gửi
    // 4. Không có gì → hiện cảnh báo nhỏ
    
    const hasText = data.text?.trim() && data.text.trim().length > 0;
    const hasTags = data.tags && data.tags.length > 0;
    const hasImages = data.images && data.images.length > 0;
    
    // Nếu không có gì cả → hiện cảnh báo nhỏ
    if (!hasText && !hasTags && !hasImages) {
      setToast({
        message: 'Vui lòng nhập góp ý, chọn tag hoặc thêm ảnh',
        type: 'error',
        isVisible: true,
      });
      return;
    }
    
    // Directly submit without confirmation modal
    setSubmitting(true);
    try {
      const reviewData = {
        tags: data.tags || [],
        text: data.text?.trim() || '',
        images: data.images || [],
        media: [],
        anonymous: data.anonymous,
      };

      await submitEventReview(eventId!, reviewData);
      
      // Update hasReviewed in localStorage
      const ticketsStr = localStorage.getItem("user_tickets");
      if (ticketsStr) {
        try {
          const tickets = JSON.parse(ticketsStr);
          const updatedTickets = tickets.map((ticket: any) => {
            if (ticket.eventId === eventId) {
              return { ...ticket, hasReviewed: true };
            }
            return ticket;
          });
          localStorage.setItem("user_tickets", JSON.stringify(updatedTickets));
        } catch (e) {
          console.error("Error updating tickets in localStorage:", e);
        }
      }
      
      setShowSuccessModal(true);
    } catch (error: any) {
      console.error('Error submitting review:', error);
      setToast({
        message: error.message || 'Không thể gửi đánh giá. Vui lòng thử lại.',
        type: 'error',
        isVisible: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Auto close modal and navigate after 5 seconds
  useEffect(() => {
    if (showSuccessModal) {
      const timer = setTimeout(() => {
        setShowSuccessModal(false);
        navigate(`/dashboard/review`);
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [showSuccessModal, navigate]);

  // Error state - only show if there's an error and no data
  if (error && !eventData) {
    return (
      <div className="event-review-page error">
        <div className="error-message">
          <X size={48} />
          <p>{error || 'Không tìm thấy sự kiện'}</p>
          <button onClick={() => navigate('/dashboard/tickets')}>
            Quay lại danh sách vé
          </button>
        </div>
      </div>
    );
  }

  // If no eventData yet, show form with placeholder
  const displayEventData = eventData || {
    id: eventId || '',
    title: 'Đang tải...',
    date: '',
    venue: '',
    cover: '',
    organizer: {
      name: '',
      logo: '',
    },
  };

  return (
    <div className="event-review-page">
      {/* Main Content */}
      <div className="review-content">
        {/* Back Button */}
        <button
          type="button"
          className="back-button"
          onClick={() => navigate('/dashboard/review')}
          aria-label="Quay lại trang đánh giá"
        >
          <ArrowLeft size={20} />
          <span>Quay lại</span>
        </button>

        {/* Event Details Section - Two Column Layout */}
        {displayEventData.cover && (
          <div className="event-details-section">
            <div className="event-cover">
              <img src={displayEventData.cover} alt={displayEventData.title} />
              <div className="cover-overlay" />
            </div>
            
            <div className="event-info">
              <h1 className="event-title">{displayEventData.title}</h1>
              
              {displayEventData.organizer.name && (
                <div className="organizer-info">
                  {displayEventData.organizer.logo && (
                    <img 
                      src={displayEventData.organizer.logo} 
                      alt={displayEventData.organizer.name} 
                      className="organizer-logo"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                      }}
                    />
                  )}
                  <span className="organizer-name">{displayEventData.organizer.name}</span>
                </div>
              )}
              
              <div className="event-meta">
                {displayEventData.date && (
                  <div className="meta-item">
                    <Calendar size={16} />
                    <span>{displayEventData.date}</span>
                  </div>
                )}
                {displayEventData.venue && (
                  <div className="meta-item">
                    <MapPin size={16} />
                    <span>{displayEventData.venue}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        <form 
          onSubmit={(e) => {
            e.preventDefault();
            const formData = watch();
            onSubmit(formData);
          }} 
          className="review-form"
        >
          {/* Title */}
          <h2 className="review-title">Bạn nghĩ sao?</h2>

          {/* Quick Tags */}
          <div className="review-section">
            <TagSelector
              value={watchedValues.tags || []}
              onChange={handleTagsChange}
            />
          </div>

          {/* Personal Comments */}
          <div className="review-section">
            <div className="textarea-wrapper">
              <textarea
                {...registerProps}
                ref={(e) => {
                  registerRef(e);
                  textareaRef.current = e;
                }}
                className="review-textarea"
                placeholder="Góp ý khác (Không bắt buộc)"
                rows={6}
                value={textareaContent}
                onChange={handleTextareaChange}
                aria-label="Nhận xét cá nhân"
              />

              {/* Image upload button */}
              <button
                type="button"
                className="image-upload-btn"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Tải ảnh lên"
              >
                <ImageIcon size={20} />
              </button>

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                style={{ display: 'none' }}
                aria-label="Chọn ảnh"
              />
            </div>
            
            {/* Image thumbnails container - moved outside textarea */}
            {uploadedImages.length > 0 && (
              <div className="image-thumbnails-container">
                {uploadedImages.map((image) => (
                  <div key={image.id} className="image-thumbnail-wrapper">
                    <img
                      src={image.preview}
                      alt="Upload preview"
                      className="image-thumbnail"
                      onClick={() => setEnlargedImage(image.preview)}
                    />
                    <button
                      type="button"
                      className="remove-image-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveImage(image.id);
                      }}
                      aria-label="Xóa ảnh"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="submit-section">
            <button
              type="submit"
              className="submit-button"
              disabled={submitting}
              aria-label="Gửi phản hồi"
            >
              {submitting ? (
                <>
                  <Loader2 size={20} className="spinner" />
                  <span>Đang gửi...</span>
                </>
              ) : (
                <>
                  <Send size={20} />
                  <span>GỬI ĐÁNH GIÁ</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="success-modal-overlay">
          <div className="success-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="success-modal-body">
              <div className="success-icon">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="12" cy="12" r="10" fill="#4CAF50"/>
                  <path d="M8 12L11 15L16 9" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <p className="success-message">
                Cảm ơn bạn đã góp ý ạ! Mọi đánh giá, dù là lời khen hay góp ý, đều là tài sản quý giá để chúng mình nhìn nhận và phát triển tốt hơn trong tương lai.
              </p>
            </div>
          </div>
        </div>
      )}
      

      {/* Image Enlarged Modal */}
      {enlargedImage && (
        <div 
          className="image-enlarged-overlay"
          onClick={() => setEnlargedImage(null)}
        >
          <div className="image-enlarged-content" onClick={(e) => e.stopPropagation()}>
            <button
              className="image-enlarged-close"
              onClick={() => setEnlargedImage(null)}
              aria-label="Đóng"
            >
              <X size={24} />
            </button>
            <img src={enlargedImage} alt="Enlarged preview" />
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

export default EventReviewDetailPage;

