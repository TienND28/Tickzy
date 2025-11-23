import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import "./PaymentModal.scss";

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  paymentMethod: "vietqr" | "shopeepay" | "zalopay";
  totalAmount: number;
  orderCode: string;
}

interface PaymentMethodConfig {
  name: string;
  logo: string;
  logoColor: string;
  instructions: string[];
  qrData: string;
}

const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  paymentMethod,
  totalAmount,
  orderCode
}) => {
  const [timeLeft, setTimeLeft] = useState({ minutes: 3, seconds: 0 });

  const paymentConfigs: Record<string, PaymentMethodConfig> = {
    vietqr: {
      name: "VietQR",
      logo: "V",
      logoColor: "#e53935",
      instructions: [
        "Mở ứng dụng Ngân hàng trên điện thoại",
        "Chọn biểu tượng: Quét mã QR",
        "Quét mã QR ở trang này",
        "Thực hiện thanh toán và xem kết quả giao dịch tại trang này (không tắt popup)"
      ],
      qrData: `vietqr://payment?amount=${totalAmount}&order=${orderCode}`
    },
    shopeepay: {
      name: "ShopeePay",
      logo: "S",
      logoColor: "#ee4d2d",
      instructions: [
        "Mở ứng dụng ShopeePay trên điện thoại",
        "Chọn biểu tượng Scan & Pay trên ShopeePay",
        "Quét mã QR ở trang này",
        "Áp dụng mã ưu đãi ShopeePay (nếu có) và thanh toán"
      ],
      qrData: `shopeepay://payment?amount=${totalAmount}&order=${orderCode}`
    },
    zalopay: {
      name: "Zalopay",
      logo: "Z",
      logoColor: "#0068ff",
      instructions: [
        "Mở ứng dụng Zalopay trên điện thoại",
        "Trên Zalopay, chọn biểu tượng Quét mọi QR",
        "Quét mã QR ở trang này",
        "Áp dụng mã ưu đãi Zalopay (nếu có) và thanh toán"
      ],
      qrData: `zalopay://payment?amount=${totalAmount}&order=${orderCode}`
    }
  };

  const config = paymentConfigs[paymentMethod];

  useEffect(() => {
    if (!isOpen) return;

    // Reset timer khi mở modal
    setTimeLeft({ minutes: 3, seconds: 0 });

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { minutes: prev.minutes - 1, seconds: 59 };
        } else {
          return { minutes: 0, seconds: 0 };
        }
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(config.qrData)}`;

  return (
    <div className="payment-modal-overlay" onClick={onClose}>
      <div className="payment-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div className="header-left">
            <div className="payment-logo" style={{ backgroundColor: config.logoColor }}>
              {config.logo}
            </div>
            <h2 className="modal-title">Thanh toán bằng {paymentMethod === "vietqr" ? "VietQR" : paymentMethod === "shopeepay" ? "ví ShopeePay" : "Zalopay"}</h2>
          </div>
          <button className="change-method-btn" onClick={onClose}>
            Đổi phương thức khác
          </button>
        </div>

        {/* Content */}
        <div className="modal-content">
          <div className="qr-section">
            <div className="qr-container">
              <div className="qr-frame">
                <img src={qrCodeUrl} alt="QR Code" className="qr-code" />
                <div className="qr-logo-overlay" style={{ backgroundColor: config.logoColor }}>
                  {config.logo}
                </div>
              </div>
              <div className="total-amount-section">
                <span className="total-label">Tổng tiền</span>
                <span className="total-value">{totalAmount.toLocaleString("vi-VN")} ₫</span>
              </div>
            </div>
          </div>

          <div className="instructions-section">
            <h3 className="instructions-title">Quét mã QR để thanh toán</h3>
            <ol className="instructions-list">
              {config.instructions.map((instruction, index) => (
                <li key={index} className="instruction-item">
                  <span className="instruction-number">{index + 1}</span>
                  <span className="instruction-text">{instruction}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Footer Timer */}
        <div className="modal-footer">
          <div className="timer-section">
            <span className="timer-label">Giao dịch sẽ kết thúc sau</span>
            <div className="timer-display">
              <div className="timer-box">{String(timeLeft.minutes).padStart(2, "0")}</div>
              <span className="timer-separator"> : </span>
              <div className="timer-box">{String(timeLeft.seconds).padStart(2, "0")}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentModal;

