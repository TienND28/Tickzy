import React, { useState } from 'react';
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
} from 'lucide-react';
import { submitEventReview } from '../../../services/reviewService';
import EventHeader from './components/EventHeader';
import TagSelector from './components/TagSelector';
import MediaUploader from './components/MediaUploader';
import SubmitModal from './components/SubmitModal';
import Toast from '../../../components/common/Toast/Toast';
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

const EventReviewDetailPage: React.FC = () => {
  const { id: eventId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Mock data - khởi tạo ngay như trang "Vé của tôi"
  const [eventData] = useState<EventData>({
    id: eventId || 'EVT123',
    title: 'Lễ hội âm thanh Hà Nội 2025',
    date: '2025-03-15',
    venue: 'Nhà hát lớn Hà Nội',
    cover: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1200&h=600&fit=crop',
    organizer: {
      name: 'Công ty Tổ chức Sự kiện ABC',
      logo: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=200&h=200&fit=crop',
    },
  });
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error'; isVisible: boolean } | null>(null);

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
      <EventHeader event={eventData} />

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
        <SubmitModal
          onConfirm={handleConfirmSubmit}
          onCancel={() => setShowSubmitModal(false)}
          submitting={submitting}
        />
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

