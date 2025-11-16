import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppSelector } from '../../hooks/reduxHooks';
import { useLoginModal } from '../../contexts/LoginModalContext';
import { useRole } from '../../hooks/useRole';
import './CreateEventPage.scss';

const CreateEventPage: React.FC = () => {
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const { openLoginModal } = useLoginModal();
  const { isUser, isOrganizer } = useRole();

  const handleCreateEvent = () => {
    if (!user) {
      openLoginModal();
      return;
    }
    
    // User role không có quyền tạo sự kiện, chỉ Organizer và Admin
    if (isUser) {
      alert('Bạn không có quyền tạo sự kiện. Chỉ Organizer và Admin mới có thể tạo sự kiện.');
      return;
    }
    
    // Chuyển hướng đến trang tạo sự kiện trong dashboard (chỉ Organizer)
    navigate('/dashboard/events/create');
  };

  return (
    <div className="create-event-page">
      <div className="container">
        <div className="page-header">
          <h1>Tạo sự kiện của bạn</h1>
          <p>Chia sẻ đam mê của bạn và kết nối với cộng đồng</p>
        </div>

        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">🎯</div>
            <h3>Dễ dàng tạo sự kiện</h3>
            <p>Giao diện thân thiện giúp bạn tạo sự kiện chỉ trong vài phút</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">💰</div>
            <h3>Quản lý vé linh hoạt</h3>
            <p>Thiết lập giá vé, khuyến mãi và theo dõi doanh thu real-time</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">📊</div>
            <h3>Phân tích chi tiết</h3>
            <p>Thống kê người tham gia, doanh thu và hiệu quả sự kiện</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🚀</div>
            <h3>Marketing hiệu quả</h3>
            <p>Chia sẻ sự kiện trên nhiều kênh và thu hút người tham gia</p>
          </div>
        </div>

        <div className="cta-section">
          <div className="cta-content">
            <h2>Sẵn sàng bắt đầu?</h2>
            <p>Tham gia cùng hàng nghìn người tổ chức sự kiện thành công trên Tickzy</p>
            <button onClick={handleCreateEvent} className="create-btn">
              {user ? 'Tạo sự kiện ngay' : 'Đăng nhập để tạo sự kiện'}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19"/>
                <line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
            </button>
          </div>
        </div>

        {!user && (
          <div className="login-notice">
            <p>
              <strong>Lưu ý:</strong> Bạn cần đăng nhập để có thể tạo và quản lý sự kiện
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CreateEventPage;