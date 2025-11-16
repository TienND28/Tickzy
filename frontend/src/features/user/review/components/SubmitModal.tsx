import React from 'react';
import { CheckCircle2, X, Loader2 } from 'lucide-react';
import './SubmitModal.scss';

interface SubmitModalProps {
  onConfirm: () => void;
  onCancel: () => void;
  submitting: boolean;
}

const SubmitModal: React.FC<SubmitModalProps> = ({ onConfirm, onCancel, submitting }) => {
  return (
    <div className="submit-modal-overlay" onClick={onCancel}>
      <div className="submit-modal-content" onClick={(e) => e.stopPropagation()}>
        <button
          className="modal-close-btn"
          onClick={onCancel}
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
              onClick={onCancel}
              disabled={submitting}
            >
              Hủy
            </button>
            <button
              type="button"
              className="confirm-btn"
              onClick={onConfirm}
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
  );
};

export default SubmitModal;

