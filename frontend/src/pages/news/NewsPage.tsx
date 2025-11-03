import React from 'react';
import './NewsPage.scss';

const NewsPage: React.FC = () => {
  return (
    <div className="news-page">
      <div className="container">
        <div className="page-header">
          <h1>Tin tức sự kiện</h1>
          <p>Cập nhật những tin tức mới nhất về sự kiện và hoạt động</p>
        </div>
        
        <div className="news-grid">
          <article className="news-card featured">
            <img src="/placeholder-news-1.jpg" alt="Tin tức nổi bật" />
            <div className="news-content">
              <span className="news-category">Sự kiện nổi bật</span>
              <h2>Festival âm nhạc mùa hè 2024 - Những điều bạn cần biết</h2>
              <p>Khám phá những festival âm nhạc đình đám nhất trong mùa hè này với line-up nghệ sĩ đặc biệt...</p>
              <div className="news-meta">
                <span>15 tháng 11, 2024</span>
                <span>•</span>
                <span>5 phút đọc</span>
              </div>
            </div>
          </article>

          <article className="news-card">
            <img src="/placeholder-news-2.jpg" alt="Hướng dẫn tổ chức sự kiện" />
            <div className="news-content">
              <span className="news-category">Hướng dẫn</span>
              <h3>10 bước tổ chức sự kiện thành công</h3>
              <p>Từ việc lên kế hoạch đến thực hiện, đây là những bước quan trọng...</p>
              <div className="news-meta">
                <span>12 tháng 11, 2024</span>
                <span>•</span>
                <span>8 phút đọc</span>
              </div>
            </div>
          </article>

          <article className="news-card">
            <img src="/placeholder-news-3.jpg" alt="Xu hướng sự kiện" />
            <div className="news-content">
              <span className="news-category">Xu hướng</span>
              <h3>Xu hướng tổ chức sự kiện năm 2024</h3>
              <p>Những xu hướng mới trong ngành tổ chức sự kiện bạn không thể bỏ lỡ...</p>
              <div className="news-meta">
                <span>10 tháng 11, 2024</span>
                <span>•</span>
                <span>6 phút đọc</span>
              </div>
            </div>
          </article>

          <article className="news-card">
            <img src="/placeholder-news-4.jpg" alt="Công nghệ sự kiện" />
            <div className="news-content">
              <span className="news-category">Công nghệ</span>
              <h3>Ứng dụng công nghệ trong tổ chức sự kiện</h3>
              <p>Cách công nghệ đang thay đổi cách chúng ta tổ chức và tham gia sự kiện...</p>
              <div className="news-meta">
                <span>8 tháng 11, 2024</span>
                <span>•</span>
                <span>7 phút đọc</span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
};

export default NewsPage;