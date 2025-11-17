import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Star, FileText, List, ChevronDown, Plus, ChevronRight } from 'lucide-react';
import './TermsPage.scss';

interface TermItem {
  id: string;
  title: string;
  content: string;
}

const TermsPage: React.FC = () => {
  const navigate = useNavigate();
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  const termsItems: TermItem[] = [
    {
      id: '1',
      title: 'Danh mục hàng hoá, dịch vụ cấm kinh doanh',
      content: `1.1. Các hàng hóa, dịch vụ bị cấm kinh doanh theo quy định của pháp luật Việt Nam:
- Vũ khí, đạn dược, vật liệu nổ, công cụ hỗ trợ, trang thiết bị kỹ thuật quân sự, quân trang, quân dụng cho lực lượng vũ trang; thiết bị, phần mềm kỹ thuật làm công cụ, phương tiện phạm tội theo quy định của Bộ luật Hình sự.
- Các chất ma túy và các chất gây nghiện khác.
- Các loại hóa chất, kháng sinh dùng trong thú y, thuốc thú y, thuốc bảo vệ thực vật thuộc danh mục cấm sử dụng.
- Thực vật, động vật hoang dã quý hiếm, động vật rừng, thủy sản thuộc danh mục cấm khai thác.
- Các loại giống cây trồng, vật nuôi thuộc danh mục cấm sản xuất, kinh doanh.
- Các loại phân bón, thức ăn chăn nuôi, thuốc thú y, thuốc bảo vệ thực vật chưa được phép lưu hành tại Việt Nam.
- Sản phẩm, hàng hóa có chứa chất phóng xạ vượt quá mức cho phép.
- Các loại đồ chơi, trò chơi có hại cho giáo dục nhân cách và sức khỏe của trẻ em, có ảnh hưởng xấu đến an ninh trật tự, an toàn xã hội.
- Các loại sách, báo, tạp chí, băng đĩa nhạc, phim, tranh, ảnh, đồ vật khác có nội dung cấm lưu hành, tiêu thụ tại Việt Nam.
- Các loại văn hóa phẩm, ấn phẩm có nội dung cấm lưu hành, tiêu thụ tại Việt Nam.
- Các loại hàng hóa, dịch vụ có tính chất lừa đảo, lừa gạt người tiêu dùng.
- Các loại hàng hóa, dịch vụ vi phạm quyền sở hữu trí tuệ.
- Các loại hàng hóa, dịch vụ khác bị cấm theo quy định của pháp luật.`
    },
    {
      id: '2',
      title: 'Danh mục hàng hóa, dịch vụ cấm quảng cáo',
      content: `2.1. Các hàng hóa, dịch vụ cấm quảng cáo theo quy định của pháp luật Việt Nam:
- Thuốc chữa bệnh cho người, vắc xin, sinh phẩm y tế, mỹ phẩm chưa được phép lưu hành tại Việt Nam.
- Thuốc lá, rượu có độ cồn từ 15 độ trở lên.
- Các loại thuốc, thực phẩm chức năng, thực phẩm bảo vệ sức khỏe chưa được cơ quan có thẩm quyền cấp phép.
- Các dịch vụ khám bệnh, chữa bệnh, phòng bệnh không được phép hoạt động.
- Các sản phẩm, dịch vụ liên quan đến tín dụng, cho vay, tài chính chưa được phép hoạt động.
- Các dịch vụ giải trí, văn hóa, thể thao vi phạm thuần phong mỹ tục, đạo đức xã hội.
- Các hàng hóa, dịch vụ có tính chất lừa đảo, lừa gạt người tiêu dùng.
- Các hàng hóa, dịch vụ vi phạm quyền sở hữu trí tuệ.
- Các hàng hóa, dịch vụ khác bị cấm quảng cáo theo quy định của pháp luật.

2.2. Quy định về nội dung quảng cáo:
- Nội dung quảng cáo phải trung thực, chính xác, không gây hiểu lầm cho người tiêu dùng.
- Nội dung quảng cáo không được vi phạm thuần phong mỹ tục, đạo đức xã hội.
- Nội dung quảng cáo không được sử dụng hình ảnh, ngôn từ kích động bạo lực, tình dục.
- Nội dung quảng cáo phải tuân thủ các quy định về bảo vệ quyền lợi trẻ em.`
    },
    {
      id: '3',
      title: 'Quy định kiểm duyệt nội dung & hình ảnh',
      content: `3.1. Quy định chung về nội dung:
- Tất cả nội dung, hình ảnh, video đăng tải trên nền tảng phải tuân thủ pháp luật Việt Nam và các quy định của nền tảng.
- Nội dung không được vi phạm thuần phong mỹ tục, đạo đức xã hội.
- Nội dung không được chứa thông tin sai sự thật, lừa đảo, gây hiểu lầm.
- Nội dung không được xúc phạm, kỳ thị, phân biệt đối xử.
- Nội dung không được kích động bạo lực, khủng bố, chiến tranh.
- Nội dung không được vi phạm quyền sở hữu trí tuệ.

3.2. Quy định về hình ảnh:
- Hình ảnh phải rõ ràng, chất lượng tốt, không bị mờ, vỡ nét.
- Hình ảnh không được chứa nội dung khiêu dâm, bạo lực, phản cảm.
- Hình ảnh không được chứa thông tin nhạy cảm, riêng tư của người khác.
- Hình ảnh phải có bản quyền hoặc được sử dụng hợp pháp.
- Hình ảnh không được chỉnh sửa, thay đổi để gây hiểu lầm.

3.3. Quy trình kiểm duyệt:
- Tất cả nội dung, hình ảnh trước khi được đăng tải sẽ được hệ thống tự động kiểm duyệt.
- Nội dung, hình ảnh vi phạm sẽ bị từ chối và không được đăng tải.
- Ban tổ chức có trách nhiệm đảm bảo nội dung, hình ảnh tuân thủ các quy định.
- Nền tảng có quyền xóa, chỉnh sửa nội dung vi phạm mà không cần thông báo trước.
- Ban tổ chức sẽ bị cảnh báo, tạm khóa hoặc vĩnh viễn khóa tài khoản nếu vi phạm nghiêm trọng.`
    }
  ];

  const toggleItem = (id: string) => {
    setExpandedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  return (
    <div className="terms-page">
      {/* Sidebar */}
      <aside className="organizer-sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo-container">
            <div className="logo-box">
              <span className="logo-text">ticket</span>
              <span className="logo-text">box</span>
            </div>
            <h2 className="sidebar-title">Organizer Center</h2>
          </div>
        </div>

        <nav className="sidebar-menu">
          <a href="/dashboard/events" className="menu-item">
            <div className="icon-wrapper">
              <Calendar size={20} />
              <Star size={12} className="star-icon" />
            </div>
            <span>Sự kiện của tôi</span>
          </a>
          <a href="/dashboard/reports" className="menu-item">
            <FileText size={20} />
            <span>Quản lý báo cáo</span>
          </a>
          <a href="/dashboard/terms" className="menu-item active">
            <List size={20} />
            <span>Điều khoản cho Ban tổ chức</span>
          </a>
        </nav>

        <div className="sidebar-footer">
          <div className="language-selector">
            <span className="language-label">Ngôn ngữ</span>
            <button className="language-button">
              <span>Vie</span>
              <span className="flag-icon">🇻🇳</span>
              <ChevronDown size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-content-wrapper">
        {/* Header */}
        <div className="terms-header">
          <div className="header-left">
            <h1 className="header-title">Điều khoản cho Ban tổ chức</h1>
          </div>
          <div className="header-right">
            <button className="btn-create-event" onClick={() => navigate('/dashboard/events/create')}>
              <Plus size={20} />
              <span>Tạo sự kiện</span>
            </button>
            <div className="account-dropdown">
              <div className="account-icon">👤</div>
              <span>Tài khoản</span>
              <ChevronDown size={16} />
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="terms-content">
          <div className="terms-card">
            {termsItems.map((item) => (
              <div key={item.id} className="term-item">
                <div 
                  className="term-item-header"
                  onClick={() => toggleItem(item.id)}
                >
                  <span className="term-item-number">{item.id}.</span>
                  <span className="term-item-title">{item.title}</span>
                  <ChevronRight 
                    size={20} 
                    className={`term-item-chevron ${expandedItems.has(item.id) ? 'expanded' : ''}`}
                  />
                </div>
                {expandedItems.has(item.id) && (
                  <div className="term-item-content">
                    <pre>{item.content}</pre>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TermsPage;

