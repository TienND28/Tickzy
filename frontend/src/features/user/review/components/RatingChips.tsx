import React from 'react';
import './RatingChips.scss';

interface RatingChipsProps {
  value?: 'Tuyệt vời' | 'Tốt' | 'Bình thường' | 'Có thiếu sót';
  stars: number;
  onChange: (summary: 'Tuyệt vời' | 'Tốt' | 'Bình thường' | 'Có thiếu sót', stars: number) => void;
  error?: string;
}

const ratingOptions = [
  { summary: 'Tuyệt vời' as const, stars: 5, color: '#16A34A' },
  { summary: 'Tốt' as const, stars: 4, color: '#3B82F6' },
  { summary: 'Bình thường' as const, stars: 3, color: '#FFB020' },
  { summary: 'Có thiếu sót' as const, stars: 2, color: '#EF4444' },
];

const RatingChips: React.FC<RatingChipsProps> = ({ value, stars, onChange, error }) => {
  const handleChipClick = (option: typeof ratingOptions[0]) => {
    onChange(option.summary, option.stars);
  };

  return (
    <div className="rating-chips">
      {/* Rating Chips */}
      <div className="chips-container">
        {ratingOptions.map((option) => (
          <button
            key={option.summary}
            type="button"
            className={`rating-chip ${value === option.summary ? 'active' : ''}`}
            onClick={() => handleChipClick(option)}
            style={{ '--chip-color': option.color } as React.CSSProperties}
            aria-label={`Đánh giá ${option.summary}`}
          >
            {option.summary}
          </button>
        ))}
      </div>

      {error && <span className="error-message">{error}</span>}
    </div>
  );
};

export default RatingChips;

