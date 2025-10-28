import React from "react";
import { Link } from "react-router-dom";
import "./footer.scss";

const Footer: React.FC = () => {
  return (
    <footer className="event-footer">
      <div className="footer-container">
        <div className="footer-content">
          <div className="footer-section">
            <h3 className="footer-title">
              <span className="footer-icon">🎉</span>
              EventHub
            </h3>
            <p className="footer-description">
              Nền tảng quản lý sự kiện hàng đầu Việt Nam. 
              Kết nối mọi người thông qua những trải nghiệm tuyệt vời.
            </p>
            <div className="social-links">
              <button className="social-link" aria-label="Facebook" onClick={() => window.open('https://facebook.com', '_blank')}>
                <span>📘</span>
              </button>
              <button className="social-link" aria-label="Twitter" onClick={() => window.open('https://twitter.com', '_blank')}>
                <span>🐦</span>
              </button>
              <button className="social-link" aria-label="Instagram" onClick={() => window.open('https://instagram.com', '_blank')}>
                <span>📷</span>
              </button>
              <button className="social-link" aria-label="LinkedIn" onClick={() => window.open('https://linkedin.com', '_blank')}>
                <span>💼</span>
              </button>
            </div>
          </div>

          <div className="footer-section">
            <h4 className="section-title">Về chúng tôi</h4>
            <ul className="footer-links">
              <li><Link to="/about">Giới thiệu</Link></li>
              <li><Link to="/careers">Tuyển dụng</Link></li>
              <li><Link to="/blog">Blog</Link></li>
              <li><Link to="/contact">Liên hệ</Link></li>
            </ul>
          </div>

          <div className="footer-section">
            <h4 className="section-title">Dịch vụ</h4>
            <ul className="footer-links">
              <li><Link to="/events">Tìm sự kiện</Link></li>
              <li><Link to="/create-event">Tạo sự kiện</Link></li>
              <li><Link to="/pricing">Bảng giá</Link></li>
              <li><Link to="/help">Trợ giúp</Link></li>
            </ul>
          </div>

          <div className="footer-section">
            <h4 className="section-title">Pháp lý</h4>
            <ul className="footer-links">
              <li><Link to="/terms">Điều khoản sử dụng</Link></li>
              <li><Link to="/privacy">Chính sách bảo mật</Link></li>
              <li><Link to="/cookies">Cookie Policy</Link></li>
              <li><Link to="/guidelines">Hướng dẫn cộng đồng</Link></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="copyright">
            © 2025 EventHub. All rights reserved. Made with ❤️ in Vietnam
          </p>
          <div className="footer-badges">
            <span className="badge">🏆 Top Platform</span>
            <span className="badge">⭐ Rated 4.9/5</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
