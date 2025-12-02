import React from "react";
import { Link } from "react-router-dom";
import "./Reset-password.scss";

const ResetPasswordPage: React.FC = () => {
  return (
    <div className="reset-password-page">
      <div className="reset-password-container">
        <div className="info-content">
          <div className="info-icon">🔒</div>
          <h1>Tính năng đang được triển khai</h1>
          <p>
            Backend hiện chưa hỗ trợ API đặt lại mật khẩu thông qua liên kết. Vui lòng quay lại trang
            "Quên mật khẩu" để gửi yêu cầu xác thực, hoặc liên hệ đội ngũ hỗ trợ để được trợ giúp trực tiếp.
          </p>
          <div className="info-actions">
            <Link to="/forgot-password" className="primary-btn">
              Quay lại trang quên mật khẩu
            </Link>
            <a className="secondary-btn" href="mailto:support@tickzy.com">
              Liên hệ hỗ trợ
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
