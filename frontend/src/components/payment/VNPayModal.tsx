import React, { useState } from "react";
import { Lightbulb, Copy, X } from "lucide-react";
import "./VNPayModal.scss";

interface VNPayModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalAmount: number;
  orderCode: string;
}

const VNPayModal: React.FC<VNPayModalProps> = ({
  isOpen,
  onClose,
  totalAmount,
  orderCode
}) => {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Mock data - trong thực tế sẽ lấy từ API
  const bankInfo = {
    name: "Ngân hàng TMCP Quân đội",
    accountHolder: "TRUONG QUANG DAT",
    accountNumber: "VQRQAFIRC9359",
    logo: "MB" // MB Bank logo
  };

  const paymentContent = `Nạp tiền ${orderCode}`;

  const handleCopy = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  if (!isOpen) return null;

  const qrData = `vietqr://payment?amount=${totalAmount}&order=${orderCode}&account=${bankInfo.accountNumber}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(qrData)}`;

  return (
    <div className="vnpay-modal-overlay" onClick={onClose}>
      <div className="vnpay-modal" onClick={(e) => e.stopPropagation()}>
        {/* Instruction Header */}
        <div className="instruction-header">
          <Lightbulb size={20} className="lightbulb-icon" />
          <p className="instruction-text">
            Mở App Ngân hàng bất kỳ để quét mã VietQR hoặc chuyển khoản chính xác số tiền bên dưới
          </p>
        </div>

        {/* Main Content */}
        <div className="vnpay-modal-content">
          {/* Left Side - QR Code */}
          <div className="qr-section">
            <div className="vietqr-label">
              <span className="vietqr-text">VIETQR</span>
              <span className="pro-text">PRO</span>
            </div>
            <div className="qr-container">
              <div className="qr-frame">
                <img src={qrCodeUrl} alt="VietQR Code" className="qr-code" />
                <div className="qr-heart-overlay">❤️</div>
              </div>
            </div>
            <div className="qr-footer-logos">
              <span className="napas-logo">napas 247</span>
              <span className="divider">|</span>
              <div className="mb-logo">{bankInfo.logo}</div>
            </div>
            <button className="cancel-btn" onClick={onClose}>
              Hủy
            </button>
          </div>

          {/* Right Side - Bank Info */}
          <div className="bank-info-section">
            <div className="bank-header">
              <div className="bank-logo-icon">⭐</div>
              <h3 className="bank-name">{bankInfo.name}</h3>
            </div>

            <div className="info-list">
              <div className="info-item">
                <div className="info-content">
                  <span className="info-label">Chủ tài khoản:</span>
                  <span className="info-value">{bankInfo.accountHolder}</span>
                </div>
              </div>

              <div className="info-item">
                <div className="info-content">
                  <span className="info-label">Số tài khoản:</span>
                  <span className="info-value">{bankInfo.accountNumber}</span>
                </div>
                <button
                  className={`copy-btn ${copiedField === "account" ? "copied" : ""}`}
                  onClick={() => handleCopy(bankInfo.accountNumber, "account")}
                >
                  <Copy size={14} />
                  {copiedField === "account" ? "Đã sao chép" : "Sao chép"}
                </button>
              </div>

              <div className="info-item">
                <div className="info-content">
                  <span className="info-label">Số tiền:</span>
                  <span className="info-value">{totalAmount.toLocaleString("vi-VN")} vnd</span>
                </div>
                <button
                  className={`copy-btn ${copiedField === "amount" ? "copied" : ""}`}
                  onClick={() => handleCopy(totalAmount.toString(), "amount")}
                >
                  <Copy size={14} />
                  {copiedField === "amount" ? "Đã sao chép" : "Sao chép"}
                </button>
              </div>

              <div className="info-item">
                <div className="info-content">
                  <span className="info-label">Nội dung:</span>
                  <span className="info-value">{paymentContent}</span>
                </div>
                <button
                  className={`copy-btn ${copiedField === "content" ? "copied" : ""}`}
                  onClick={() => handleCopy(paymentContent, "content")}
                >
                  <Copy size={14} />
                  {copiedField === "content" ? "Đã sao chép" : "Sao chép"}
                </button>
              </div>
            </div>

            <div className="warning-note">
              Lưu ý: Nhập chính xác số tiền {totalAmount.toLocaleString("vi-VN")} khi chuyển khoản
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VNPayModal;

