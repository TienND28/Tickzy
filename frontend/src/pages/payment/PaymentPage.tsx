import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "./PaymentPage.scss";

interface PaymentData {
  eventInfo?: {
    id: string;
    title: string;
    date: string;
    location: string;
    address: string;
  };
  ticketInfo?: {
    type: string;
    price: number;
    quantity: number;
  };
  paymentMethod?: string;
}

const PaymentPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [paymentData, setPaymentData] = useState<PaymentData | null>(null);
  const [timeLeft, setTimeLeft] = useState({ minutes: 14, seconds: 35 });
  const [orderCode] = useState(() => {
    // Tạo mã đơn hàng ngẫu nhiên
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000000);
    return `${timestamp}_TKBWEB01_${random}`;
  });

  useEffect(() => {
    // Lấy dữ liệu từ location state
    if (location.state) {
      setPaymentData(location.state);
    } else {
      // Fallback nếu không có dữ liệu
      navigate("/checkout");
    }
  }, [location.state, navigate]);

  useEffect(() => {
    // Timer countdown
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
  }, []);

  const totalAmount = paymentData?.ticketInfo
    ? paymentData.ticketInfo.price * paymentData.ticketInfo.quantity
    : 300000;

  const handleCancel = () => {
    if (window.confirm("Bạn có chắc chắn muốn hủy thanh toán?")) {
      navigate("/checkout");
    }
  };

  // Tạo QR code URL (sử dụng API QR code online)
  // Trong thực tế, sẽ sử dụng API từ VNPAY để tạo QR code
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(
    `vnpay://payment?amount=${totalAmount}&order=${orderCode}`
  )}`;

  if (!paymentData) {
    return (
      <div className="payment-page">
        <div className="container">Đang tải...</div>
      </div>
    );
  }

  return (
    <div className="payment-page">
      {/* Header */}
      <div className="payment-header">
        <div className="container">
          <div className="header-content">
            <div className="logo-section">
              <div className="vnpay-logo">
                <span className="logo-text-red">VNPAY</span>
                <span className="logo-text-blue">QR</span>
              </div>
            </div>
            <div className="timer-section">
              <span className="timer-label">Giao dịch hết hạn sau</span>
              <div className="timer-display">
                <span className="timer-value">
                  {String(timeLeft.minutes).padStart(2, "0")}
                </span>
                <span className="timer-separator"> : </span>
                <span className="timer-value">
                  {String(timeLeft.seconds).padStart(2, "0")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Alert Banner */}
      <div className="alert-banner">
        <div className="container">
          <div className="alert-content">
            <span className="alert-icon">⚠️</span>
            <span className="alert-text">
              Quý khách vui lòng không tắt trình duyệt cho đến khi nhận được kết quả giao dịch trên website. 
              Trường hợp đã thanh toán nhưng chưa nhận kết quả giao dịch, vui lòng bấm{" "}
              <a href="#" className="alert-link">"Tại đây"</a> để nhận kết quả. Xin cảm ơn!
            </span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="payment-content">
        <div className="container">
          <div className="payment-grid">
            {/* Left Column - Order Information */}
            <div className="order-info-column">
              <h2 className="section-title">Thông tin đơn hàng</h2>
              <div className="info-card">
                <div className="info-row">
                  <span className="info-label">Số tiền thanh toán</span>
                  <span className="info-value payment-amount">{totalAmount.toLocaleString("vi-VN")}VND</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Giá trị đơn hàng</span>
                  <span className="info-value">{totalAmount.toLocaleString("vi-VN")}VND</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Phí giao dịch</span>
                  <span className="info-value">0VND</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Mã đơn hàng</span>
                  <span className="info-value code">{orderCode}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Nhà cung cấp</span>
                  <span className="info-value">CÔNG TY TNHH TICKETBOX</span>
                </div>
              </div>
            </div>

            {/* Right Column - QR Code */}
            <div className="qr-column">
              <div className="qr-section">
                <a href="#" className="instruction-link">Hướng dẫn thanh toán</a>
                <div className="qr-container">
                  <div className="qr-frame">
                    <img src={qrCodeUrl} alt="QR Code" className="qr-code" />
                    <div className="qr-logo-overlay">
                      <span className="qr-logo-text-red">VNPAY</span>
                      <span className="qr-logo-text-blue">QR</span>
                    </div>
                  </div>
                </div>
                <div className="scan-text">Scan to Pay</div>
                <button className="cancel-btn" onClick={handleCancel}>
                  Hủy thanh toán
                </button>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="payment-footer">
            <div className="footer-left">
              <span className="footer-icon">✉️</span>
              <span className="footer-email">hotrovnpay@vnpay.vn</span>
            </div>
            <div className="footer-right">
              <div className="security-badge secure">
                <span className="badge-icon">🔒</span>
                <span className="badge-text">secure</span>
              </div>
              <div className="security-badge pci">
                <span className="badge-text">PCI DSS</span>
                <span className="badge-text-small">GLOBAL SECURE</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;

