import React from 'react';
import { Star, Image as ImageIcon } from 'lucide-react';
import { EventData } from '../EventReviewDetailPage';
import './ReviewPreviewCard.scss';

interface PreviewData {
  ratingSummary?: 'Tuyệt vời' | 'Tốt' | 'Bình thường' | 'Có thiếu sót';
  stars: number;
  tags: string[];
  text: string;
  media: File[];
  anonymous: boolean;
  userName: string;
  userAvatar?: string;
}

interface ReviewPreviewCardProps {
  data: PreviewData;
  event: EventData;
}

const ReviewPreviewCard: React.FC<ReviewPreviewCardProps> = ({ data, event }) => {
  const getRatingColor = (summary?: string) => {
    switch (summary) {
      case 'Tuyệt vời':
        return '#16A34A';
      case 'Tốt':
        return '#3B82F6';
      case 'Bình thường':
        return '#FFB020';
      case 'Có thiếu sót':
        return '#EF4444';
      default:
        return '#9CA3AF';
    }
  };

  const previewMediaUrl = data.media.length > 0 ? URL.createObjectURL(data.media[0]) : null;

  return (
    <div className="review-preview-card">
      <div className="preview-header">
        <div className="preview-user">
          {data.userAvatar ? (
            <img src={data.userAvatar} alt={data.userName} className="user-avatar" />
          ) : (
            <div className="user-avatar-placeholder">
              {data.userName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="user-info">
            <span className="user-name">
              {data.anonymous ? 'Người dùng ẩn danh' : data.userName}
            </span>
            <span className="user-badge">Đã tham gia</span>
          </div>
        </div>
      </div>

      <div className="preview-content">
        {data.ratingSummary && (
          <div className="preview-rating">
            <div
              className="rating-badge"
              style={{ '--rating-color': getRatingColor(data.ratingSummary) } as React.CSSProperties}
            >
              {data.ratingSummary}
            </div>
            <div className="preview-stars">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={16}
                  fill={star <= data.stars ? 'currentColor' : 'none'}
                  className={star <= data.stars ? 'filled' : ''}
                />
              ))}
              <span className="star-count">{data.stars}/5</span>
            </div>
          </div>
        )}

        {data.tags.length > 0 && (
          <div className="preview-tags">
            {data.tags.map((tag, index) => (
              <span key={index} className="preview-tag">
                {tag}
              </span>
            ))}
          </div>
        )}

        {data.text && (
          <p className="preview-text">{data.text}</p>
        )}

        {previewMediaUrl && (
          <div className="preview-media">
            <img src={previewMediaUrl} alt="Preview" />
            {data.media.length > 1 && (
              <div className="media-count">
                <ImageIcon size={16} />
                <span>+{data.media.length - 1}</span>
              </div>
            )}
          </div>
        )}

        {!data.ratingSummary && !data.text && data.tags.length === 0 && (
          <div className="preview-empty">
            <p>Bắt đầu nhập để xem trước đánh giá của bạn</p>
          </div>
        )}
      </div>

      <div className="preview-footer">
        <span className="preview-event-name">{event.title}</span>
      </div>
    </div>
  );
};

export default ReviewPreviewCard;

