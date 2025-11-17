import React, { useCallback, useEffect, useState } from "react";
import "./ContactPage.scss";

const ContactPage: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);
  const [showPopup, setShowPopup] = useState(false);

  const handleSubmit = useCallback((e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Optional: reset form fields after submit
    e.currentTarget.reset();
    // Show success notice
    setSubmitted(true);
    setShowPopup(true);
  }, []);

  useEffect(() => {
    if (!showPopup) return;
    const timer = setTimeout(() => setShowPopup(false), 3200);
    return () => clearTimeout(timer);
  }, [showPopup]);

  return (
    <div className="contact-page">
      {/* HERO */}
      <section className="contact-hero">
        <div className="glow-layer" />
        <div className="sparkles" aria-hidden>
          {Array.from({ length: 18 }).map((_, i) => (
            <span key={i} />
          ))}
        </div>
        <div className="hero-inner">
          <h1>
            Liên hệ <span className="shiny">Tickzy</span>
          </h1>
          <p>Rất vui được nghe bạn chia sẻ. Hãy để lại lời nhắn, chúng tôi sẽ phản hồi sớm nhất.</p>
        </div>
      </section>

      {/* BODY */}
      <section className="contact-body">
        <div className="col form-col">
          <form className="contact-form" onSubmit={handleSubmit}>
            <h2 className="form-title">Gửi liên hệ cho Tickzy</h2>

            {/* Submit feedback for screen readers */}
            <div className="sr-live" aria-live="polite">
              {submitted && <span className="visually-hidden">Đã ghi nhận liên hệ, chúng tôi sẽ liên hệ lại sớm nhất.</span>}
            </div>
            <div className="field">
              <label htmlFor="name">Họ và tên</label>
              <input id="name" type="text" placeholder="Nguyễn Văn A" required />
            </div>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" type="email" placeholder="ban@example.com" required />
            </div>
            <div className="field">
              <label htmlFor="phone">Số điện thoại</label>
              <input id="phone" type="tel" placeholder="09xx xxx xxx" />
            </div>
            <div className="field">
              <label htmlFor="subject">Chủ đề</label>
              <input id="subject" type="text" placeholder="Tư vấn sự kiện / Hợp tác..." />
            </div>
            <div className="field">
              <label htmlFor="message">Nội dung</label>
              <textarea id="message" rows={6} placeholder="Bạn muốn nhắn điều gì?" />
            </div>
            <div className="actions">
              <button className="btn ghost" type="submit">Gửi liên hệ</button>
              <button className="btn ghost" type="reset">Làm mới</button>
            </div>
          </form>
        </div>

        <div className="col info-col">
          <div className="info-card">
            <div className="card-icon phone">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </div>
            <div className="card-content">
              <div className="label">Hotline</div>
              <div className="value">1900 123 456</div>
            </div>
          </div>

          <div className="info-card">
            <div className="card-icon email">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                <polyline points="22,6 12,13 2,6" />
              </svg>
            </div>
            <div className="card-content">
              <div className="label">Email</div>
              <div className="value">support@tickzy.vn</div>
            </div>
          </div>

          <div className="info-card">
            <div className="card-icon location">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            </div>
            <div className="card-content">
              <div className="label">Văn phòng</div>
              <div className="value">123 Lê Lợi, Q.1, TP.HCM</div>
            </div>
          </div>
        </div>
      </section>
      {showPopup && (
        <div className="success-popup" role="dialog" aria-modal="true" aria-labelledby="success-title">
          <div className="popup-card" role="document">
            <button className="popup-close" aria-label="Đóng" onClick={() => setShowPopup(false)}>×</button>
            <div className="confetti" aria-hidden>
              {Array.from({ length: 24 }).map((_, i) => (
                <span key={i} />
              ))}
            </div>
            <div className="popup-content">
              <div className="popup-icon">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="popup-text">
                <h3 id="success-title">Gửi liên hệ thành công!</h3>
                <p>Đã ghi nhận, chúng tôi sẽ liên hệ lại sớm nhất.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContactPage;
