import React, { useState } from "react";
import "./ContactPage.scss";

const ContactPage: React.FC = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Xử lý gửi form
    console.log("Contact form submitted:", formData);
    alert("Cảm ơn bạn đã liên hệ! Chúng tôi sẽ phản hồi sớm nhất có thể.");
    setFormData({ name: "", email: "", subject: "", message: "" });
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <div className="contact-page">
      <div className="page-header">
        <h1>Liên hệ với chúng tôi</h1>
        <p>
          Chúng tôi luôn sẵn sàng hỗ trợ bạn trong việc tổ chức và tham gia sự
          kiện
        </p>
      </div>
      <div className="container">
        <div className="contact-content">
          <div className="contact-info">
            <div className="info-card">
              <div className="info-icon">📍</div>
              <h3>Địa chỉ</h3>
              <p>
                123 Đường ABC, Quận 1<br />
                TP. Hồ Chí Minh, Việt Nam
              </p>
            </div>

            <div className="info-card">
              <div className="info-icon">📞</div>
              <h3>Điện thoại</h3>
              <p>
                +84 123 456 789
                <br />
                +84 987 654 321
              </p>
            </div>

            <div className="info-card">
              <div className="info-icon">✉️</div>
              <h3>Email</h3>
              <p>
                support@tickzy.vn
                <br />
                contact@tickzy.vn
              </p>
            </div>

            <div className="info-card">
              <div className="info-icon">⏰</div>
              <h3>Giờ làm việc</h3>
              <p>
                Thứ 2 - Thứ 6: 8:00 - 18:00
                <br />
                Thứ 7 - Chủ nhật: 9:00 - 17:00
              </p>
            </div>
          </div>

          <div className="contact-form">
            <h2>Gửi tin nhắn cho chúng tôi</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="name">Họ và tên *</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="Nhập họ và tên của bạn"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="email">Email *</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    placeholder="Nhập email của bạn"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="subject">Chủ đề</label>
                <input
                  type="text"
                  id="subject"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="Chủ đề tin nhắn"
                />
              </div>

              <div className="form-group">
                <label htmlFor="message">Tin nhắn *</label>
                <textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  rows={6}
                  placeholder="Nhập tin nhắn của bạn..."
                />
              </div>

              <button type="submit" className="submit-btn">
                <span>Gửi tin nhắn</span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <line x1="22" y1="2" x2="11" y2="13" />
                  <polygon points="22,2 15,22 11,13 2,9" />
                </svg>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactPage;
