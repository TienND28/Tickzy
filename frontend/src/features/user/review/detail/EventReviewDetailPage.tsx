import React, { useState, useCallback, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import {
  ArrowLeft,
  Image as ImageIcon,
  Send,
  CheckCircle2,
  Loader2,
  X,
  Calendar,
  MapPin,
  Upload,
  Move,
} from 'lucide-react';
import { submitEventReview, getEventById } from '../../../../services/reviewService';
import Toast from '../../../../components/common/Toast/Toast';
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
  tags?: string[];
  text?: string;
  media?: File[];
  anonymous: boolean;
}

const reviewSchema = yup.object({
  tags: yup.array().of(yup.string()).default([]),
  text: yup.string().default(''),
  media: yup.array().of(yup.mixed<File>()).default([]),
  anonymous: yup.boolean().default(false),
});

// Tag Selector Component (inline)
const suggestedTags = [
  'Âm thanh tốt',
  'Check-in chậm',
  'Chỗ ngồi thoải mái',
  'Giá quá cao',
  'Tổ chức tốt',
  'Thức ăn ngon',
  'Giao thông thuận tiện',
  'Nhân viên thân thiện',
  'Không gian đẹp',
  'Thiếu chỗ đậu xe',
];

interface TagSelectorProps {
  value: string[];
  onChange: (tags: string[]) => void;
}

const TagSelector: React.FC<TagSelectorProps> = ({ value, onChange }) => {
  const handleTagToggle = (tag: string) => {
    if (value.includes(tag)) {
      onChange(value.filter((t) => t !== tag));
    } else {
      onChange([...value, tag]);
    }
  };

  const handleRemoveTag = (tag: string) => {
    onChange(value.filter((t) => t !== tag));
  };

  return (
    <div className="tag-selector">
      <div className="suggested-tags">
        {suggestedTags.map((tag) => (
          <button
            key={tag}
            type="button"
            className={`suggested-tag ${value.includes(tag) ? 'active' : ''}`}
            onClick={() => handleTagToggle(tag)}
            aria-label={`Chọn tag ${tag}`}
          >
            {tag}
          </button>
        ))}
      </div>

      {value.length > 0 && (
        <div className="selected-tags">
          <span className="selected-label">Đã chọn:</span>
          {value.map((tag) => (
            <span key={tag} className="selected-tag">
              {tag}
              <button
                type="button"
                className="remove-tag-btn"
                onClick={() => handleRemoveTag(tag)}
                aria-label={`Xóa tag ${tag}`}
              >
                <X size={14} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

// Media Uploader Component (inline)
interface MediaUploaderProps {
  value: File[];
  onChange: (files: File[]) => void;
  maxFiles?: number;
}

const MediaUploader: React.FC<MediaUploaderProps> = ({ value, onChange, maxFiles = 6 }) => {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  // Generate preview URLs
  useEffect(() => {
    const urls = value.map((file) => URL.createObjectURL(file));
    setPreviewUrls(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [value]);

  const compressImage = async (file: File): Promise<File> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxWidth = 1920;
          const maxHeight = 1080;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxWidth) {
              height = (height * maxWidth) / width;
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = (width * maxHeight) / height;
              height = maxHeight;
            }
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (blob) {
                const compressedFile = new File([blob], file.name, {
                  type: 'image/jpeg',
                  lastModified: Date.now(),
                });
                resolve(compressedFile);
              } else {
                resolve(file);
              }
            },
            'image/jpeg',
            0.8
          );
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleFileSelect = useCallback(async (files: FileList | null) => {
    if (!files) return;

    const newFiles: File[] = [];
    const remainingSlots = maxFiles - value.length;

    for (let i = 0; i < Math.min(files.length, remainingSlots); i++) {
      const file = files[i];
      if (file.type.startsWith('image/')) {
        try {
          const compressed = await compressImage(file);
          newFiles.push(compressed);
        } catch (error) {
          console.error('Error compressing image:', error);
          newFiles.push(file);
        }
      }
    }

    onChange([...value, ...newFiles]);
  }, [value, maxFiles, onChange]);

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      const files = e.dataTransfer.files;
      await handleFileSelect(files);
    },
    [handleFileSelect]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleRemove = (index: number) => {
    const newFiles = value.filter((_, i) => i !== index);
    onChange(newFiles);
  };

  const handleReorder = (fromIndex: number, toIndex: number) => {
    const newFiles = [...value];
    const [removed] = newFiles.splice(fromIndex, 1);
    newFiles.splice(toIndex, 0, removed);
    onChange(newFiles);
  };

  const handleImageClick = (index: number) => {
    const url = previewUrls[index];
    if (url) {
      window.open(url, '_blank');
    }
  };

  return (
    <div className="media-uploader">
      {value.length < maxFiles && (
        <div
          className="upload-area"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
        >
          <input
            type="file"
            id="media-upload"
            multiple
            accept="image/*"
            onChange={(e) => handleFileSelect(e.target.files)}
            className="upload-input"
            aria-label="Upload images"
          />
          <label htmlFor="media-upload" className="upload-label">
            <Upload size={32} />
            <span>Kéo thả ảnh vào đây hoặc click để chọn</span>
            <span className="upload-hint">Tối đa {maxFiles} ảnh (JPG, PNG)</span>
          </label>
        </div>
      )}

      {value.length > 0 && (
        <div className="media-gallery">
          {value.map((file, index) => (
            <div
              key={index}
              className="media-item"
              draggable
              onDragStart={() => setDraggedIndex(index)}
              onDragOver={(e) => {
                e.preventDefault();
                if (draggedIndex !== null && draggedIndex !== index) {
                  handleReorder(draggedIndex, index);
                  setDraggedIndex(index);
                }
              }}
              onDragEnd={() => setDraggedIndex(null)}
            >
              <div className="media-preview" onClick={() => handleImageClick(index)}>
                <img src={previewUrls[index]} alt={`Preview ${index + 1}`} />
                <div className="media-overlay">
                  <ImageIcon size={20} />
                </div>
              </div>
              <div className="media-actions">
                <button
                  type="button"
                  className="reorder-btn"
                  aria-label="Sắp xếp lại"
                >
                  <Move size={16} />
                </button>
                <button
                  type="button"
                  className="remove-btn"
                  onClick={() => handleRemove(index)}
                  aria-label="Xóa ảnh"
                >
                  <X size={16} />
                </button>
              </div>
              {index === 0 && <span className="primary-badge">Ảnh chính</span>}
            </div>
          ))}
        </div>
      )}

      {value.length >= maxFiles && (
        <p className="max-files-message">Đã đạt tối đa {maxFiles} ảnh</p>
      )}
    </div>
  );
};

const EventReviewDetailPage: React.FC = () => {
  const { id: eventId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [eventData, setEventData] = useState<EventData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error'; isVisible: boolean } | null>(null);

  // Load event data based on eventId
  useEffect(() => {
    const loadEventData = async () => {
      if (!eventId) {
        setError('Event ID không hợp lệ');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const event = await getEventById(eventId);
        setEventData(event);
      } catch (err: any) {
        console.error('Error loading event:', err);
        setError(err.message || 'Không thể tải thông tin sự kiện');
      } finally {
        setLoading(false);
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
      tags: [],
      text: '',
      media: [],
      anonymous: false,
    },
  });

  const watchedValues = watch();

  // Handle tag change
  const handleTagsChange = (tags: string[]) => {
    setValue('tags', tags);
  };

  // Handle media change
  const handleMediaChange = (files: File[]) => {
    setValue('media', files);
  };

  // Handle form submit
  const onSubmit = async (data: ReviewFormData) => {
    // Validate that at least text or tags or media is provided
    if (!data.text?.trim() && (!data.tags || data.tags.length === 0) && (!data.media || data.media.length === 0)) {
      setToast({
        message: 'Vui lòng điền ít nhất một trong các mục: mô tả, tag hoặc hình ảnh',
        type: 'error',
        isVisible: true,
      });
      return;
    }
    setShowSubmitModal(true);
  };

  const handleConfirmSubmit = async () => {
    const formData = watch();
    setSubmitting(true);

    try {
      await submitEventReview(eventId!, formData);
      
      // Cập nhật hasReviewed trong localStorage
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
      
      setShowSubmitModal(false);
      setToast({ message: 'Đánh giá đã được gửi thành công!', type: 'success', isVisible: true });
      
      setTimeout(() => {
        navigate(`/dashboard/tickets`);
      }, 2000);
    } catch (error: any) {
      console.error('Error submitting review:', error);
      setShowSubmitModal(false);
      setToast({
        message: error.message || 'Không thể gửi đánh giá. Vui lòng thử lại.',
        type: 'error',
        isVisible: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="event-review-page loading">
        <div className="loading-spinner">
          <Loader2 size={48} className="spinner" />
          <p>Đang tải thông tin sự kiện...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !eventData) {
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

  return (
    <div className="event-review-page">
      {/* Back Button */}
      <button
        className="back-button"
        onClick={() => navigate(-1)}
        aria-label="Quay lại"
      >
        <ArrowLeft size={20} />
        <span>Quay lại</span>
      </button>

      {/* Event Header */}
      <div className="event-header-review">
        <div className="event-cover">
          <img src={eventData.cover} alt={eventData.title} />
          <div className="cover-overlay" />
        </div>
        
        <div className="event-info">
          <div className="organizer-info">
            <img src={eventData.organizer.logo} alt={eventData.organizer.name} className="organizer-logo" />
            <span className="organizer-name">{eventData.organizer.name}</span>
          </div>
          
          <h1 className="event-title">{eventData.title}</h1>
          
          <div className="event-meta">
            <div className="meta-item">
              <Calendar size={18} />
              <span>{eventData.date}</span>
            </div>
            <div className="meta-item">
              <MapPin size={18} />
              <span>{eventData.venue}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="review-content">
        <form onSubmit={handleSubmit(onSubmit)} className="review-form">
          <div className="review-content-grid">
            {/* Left: Tags Section */}
            <div className="form-section tags-section">
              <h3 className="section-title">
                <CheckCircle2 size={20} />
                Tag nhanh
              </h3>
              <TagSelector
                value={watchedValues.tags || []}
                onChange={handleTagsChange}
              />
              
              {/* Submit Button */}
              <div className="submit-button-wrapper">
                <button
                  type="submit"
                  className="submit-button"
                  disabled={submitting}
                  aria-label="Gửi đánh giá"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={18} className="spinner" />
                      <span>Đang gửi...</span>
                    </>
                  ) : (
                    <>
                      <Send size={18} />
                      <span>Gửi đánh giá </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Right: Text & Media Section */}
            <div className="form-section text-media-section">
              {/* Text Section */}
              <div className="text-section">
                <h3 className="section-title">
                  <Send size={20} />
                  Mô tả chi tiết
                </h3>
                <textarea
                  {...register('text')}
                  className="review-textarea"
                  placeholder="Mình thích phần X, nhưng cần cải thiện Y..."
                  rows={6}
                  aria-label="Mô tả chi tiết đánh giá"
                />
              </div>

              {/* Media Upload Section */}
              <div className="media-section">
                <h3 className="section-title">
                  <ImageIcon size={20} />
                  Hình ảnh (tối đa 6 ảnh)
                </h3>
                <MediaUploader
                  value={watchedValues.media || []}
                  onChange={handleMediaChange}
                  maxFiles={6}
                />
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="submit-modal-overlay" onClick={() => setShowSubmitModal(false)}>
          <div className="submit-modal-content" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close-btn"
              onClick={() => setShowSubmitModal(false)}
              disabled={submitting}
              aria-label="Đóng"
            >
              <X size={20} />
            </button>

            <div className="modal-body">
              <div className="modal-icon">
                <CheckCircle2 size={48} />
              </div>
              <h2 className="modal-title">Xác nhận gửi đánh giá</h2>
              <p className="modal-message">
                Bạn có chắc chắn muốn gửi đánh giá này tới nhà tổ chức? Đánh giá của bạn sẽ được
                hiển thị công khai.
              </p>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowSubmitModal(false)}
                  disabled={submitting}
                >
                  Hủy
                </button>
                <button
                  type="button"
                  className="confirm-btn"
                  onClick={handleConfirmSubmit}
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={18} className="spinner" />
                      <span>Đang gửi...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={18} />
                      <span>Xác nhận gửi</span>
                    </>
                  )}
                </button>
              </div>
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

export default EventReviewDetailPage;

