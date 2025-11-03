import React from "react";
import { Link } from "react-router-dom";
import "./Footer.scss";

const Footer: React.FC = () => {
  return (
    <footer className="event-footer">
      <div className="footer-container">
        <div className="footer-content">
          <div className="footer-section">
            <div className="footer-title">
              <img src="/Logo.png" alt="Tickzy Logo" className="footer-logo" />
              <div className="footer-brand">
                <h3>Tickzy</h3>
                <p className="footer-slogan">Click là đi !</p>
              </div>
            </div>

            <p className="footer-description">
              Tickzy – người bạn đồng hành cùng bạn trong mọi sự kiện. <br />
              Cùng bạn lan tỏa cảm xúc và niềm vui.
            </p>
            <div className="social-links">
              <button
                className="social-link"
                aria-label="Facebook"
                onClick={() => window.open("https://facebook.com", "_blank")}
              >
                <img
                  src="/footer/facebook.png"
                  alt="Facebook"
                  className="social-icon"
                />
              </button>
              
              <button
                className="social-link"
                aria-label="Instagram"
                onClick={() => window.open("https://instagram.com", "_blank")}
              >
                <img
                  src="/footer/instagram.png"
                  alt="Instagram"
                  className="social-icon"
                />
              </button>

              <button
                className="social-link"
                aria-label="Twitter"
                onClick={() => window.open("https://twitter.com", "_blank")}
              >
                <img
                  src="/footer/twitter.png"
                  alt="Twitter"
                  className="social-icon"
                />
              </button>
              
              <button
                className="social-link"
                aria-label="TikTok"
                onClick={() => window.open("https://tiktok.com/", "_blank")}
              >
                <img
                  src="/footer/tiktok.png"
                  alt="TikTok"
                  className="social-icon"
                />
              </button>
            </div>
          </div>

          <div className="footer-section">
            <h4>Về chúng tôi</h4>
            <ul className="footer-links">
              <li>
                <Link to="/about">Giới thiệu</Link>
              </li>
              <li>
                <Link to="/careers">Tuyển dụng</Link>
              </li>
              <li>
                <Link to="/blog">Blog</Link>
              </li>
              <li>
                <Link to="/contact">Liên hệ</Link>
              </li>
            </ul>
          </div>

          <div className="footer-section">
            <h4>Dịch vụ</h4>
            <ul className="footer-links">
              <li>
                <Link to="/events">Tìm sự kiện</Link>
              </li>
              <li>
                <Link to="/create-event">Tạo sự kiện</Link>
              </li>
              <li>
                <Link to="/pricing">Bảng giá</Link>
              </li>
              <li>
                <Link to="/help">Trợ giúp</Link>
              </li>
            </ul>
          </div>

          <div className="footer-section">
            <h4>Pháp lý</h4>
            <ul className="footer-links">
              <li>
                <Link to="/terms">Điều khoản sử dụng</Link>
              </li>
              <li>
                <Link to="/privacy">Chính sách bảo mật</Link>
              </li>
              <li>
                <Link to="/cookies">Cookie Policy</Link>
              </li>
              <li>
                <Link to="/guidelines">Hướng dẫn cộng đồng</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="copyright">
            © 2025 Tickzy. All rights reserved. Made with ❤️ in Vietnam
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
