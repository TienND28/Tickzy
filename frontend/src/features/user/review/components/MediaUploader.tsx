import React, { useCallback, useState } from 'react';
import { Upload, X, Image as ImageIcon, Move } from 'lucide-react';
import './MediaUploader.scss';

interface MediaUploaderProps {
  value: File[];
  onChange: (files: File[]) => void;
  maxFiles?: number;
}

const MediaUploader: React.FC<MediaUploaderProps> = ({ value, onChange, maxFiles = 6 }) => {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  // Generate preview URLs
  React.useEffect(() => {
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

  const handleFileSelect = async (files: FileList | null) => {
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
  };

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      const files = e.dataTransfer.files;
      await handleFileSelect(files);
    },
    [value, maxFiles]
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
    // Open fullscreen modal (simplified - can be enhanced)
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

export default MediaUploader;

