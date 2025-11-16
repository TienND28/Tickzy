import React from 'react';
import { X } from 'lucide-react';
import './TagSelector.scss';

interface TagSelectorProps {
  value: string[];
  onChange: (tags: string[]) => void;
}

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

export default TagSelector;

