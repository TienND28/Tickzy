import React from "react";
import { CheckCircle, XCircle, Wallet, X } from "lucide-react";
import "./PaymentResultModal.scss";

interface PaymentResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: "success" | "insufficient";
  amount?: number;
  onNavigateToWallet?: () => void;
  onViewTickets?: () => void;
}

const PaymentResultModal: React.FC<PaymentResultModalProps> = ({
  isOpen,
  onClose,
  type,
  amount,
  onNavigateToWallet,
  onViewTickets
}) => {
  if (!isOpen) return null;

  return (
    <div className="payment-result-modal-overlay" onClick={onClose}>
      <div className="payment-result-modal" onClick={(e) => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose}>
          <X size={20} />
        </button>

        {type === "success" ? (
          <>
            <div className="result-icon success">
              <CheckCircle size={64} />
            </div>
            <h2 className="result-title">Mua vé thành công!</h2>
            <p className="result-message">
              Vé của bạn đã được thêm vào mục "Vé của tôi" - "Đang xử lý".
              <br />
              Vui lòng kiểm tra email để nhận vé điện tử.
            </p>
            <div className="result-actions">
              <button className="result-btn primary" onClick={onViewTickets || onClose}>
                Xem vé của tôi
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="result-icon error">
              <XCircle size={64} />
            </div>
            <h2 className="result-title">Số dư không đủ</h2>
            <p className="result-message">
              Số dư trong ví của bạn không đủ để thanh toán.
              <br />
              <strong>Số tiền cần thanh toán: {amount?.toLocaleString("vi-VN")} ₫</strong>
            </p>
            <div className="result-actions">
              <button 
                className="result-btn primary" 
                onClick={onNavigateToWallet}
              >
                <Wallet size={18} />
                Nạp tiền vào ví
              </button>
              <button className="result-btn secondary" onClick={onClose}>
                Đóng
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PaymentResultModal;

