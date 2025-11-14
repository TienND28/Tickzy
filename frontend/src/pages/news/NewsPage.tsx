import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import "./NewsPage.scss";

type NewsItem = {
  id: string;
  title: string;
  date: string;
  category: string;
  image: string;
  excerpt: string;
  hot?: boolean;
};

const NEWS: NewsItem[] = [
  {
    id: "1",
    title: "Music Festival 2025 bùng nổ trở lại",
    date: "07/11/2025",
    category: "Âm nhạc",
    image:
      "https://images.unsplash.com/photo-1511379938547-c1f69419868d?q=80&w=1600&auto=format&fit=crop",
    excerpt:
      "Sự kiện âm nhạc lớn nhất năm với dàn line-up hàng đầu và hiệu ứng ánh sáng đỉnh cao.",
    hot: true,
  },
  {
    id: "2",
    title: "Tech Summit: AI & Future",
    date: "15/11/2025",
    category: "Công nghệ",
    image:
      "https://images.unsplash.com/photo-1531297484001-80022131f5a1?q=80&w=1600&auto=format&fit=crop",
    excerpt:
      "Cập nhật xu hướng AI, sản phẩm mới và các case study triển khai thực tế tại doanh nghiệp.",
  },
  {
    id: "3",
    title: "Startup Talk: Gọi vốn Series A",
    date: "22/11/2025",
    category: "Khởi nghiệp",
    image:
      "https://images.unsplash.com/photo-1532614338840-ab30cf10ed36?q=80&w=1600&auto=format&fit=crop",
    excerpt:
      "Diễn giả chia sẻ hành trình gọi vốn và chiến lược phát triển bền vững sau khi scale-up.",
  },
  {
    id: "4",
    title: "Fashion Week – Shine in Gold",
    date: "30/11/2025",
    category: "Thời trang",
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=1600&auto=format&fit=crop",
    excerpt:
      "Sàn diễn rực rỡ với bộ sưu tập lấp lánh, tôn vinh chất liệu ánh kim của mùa lễ hội.",
    hot: true,
  },
  {
    id: "5",
    title: "Art Expo – Lights & Motion",
    date: "05/12/2025",
    category: "Nghệ thuật",
    image:
      "https://selex.vn/wp-content/uploads/2025/09/539497735_122112964076970844_4522029410542851901_n.jpg",
    excerpt:
      "Triển lãm nghệ thuật số với tương tác thời gian thực và trải nghiệm đa giác quan.",
  },
  {
    id: "6",
    title: "Developer Day – Web Trends",
    date: "12/12/2025",
    category: "Công nghệ",
    image:
      "https://images.unsplash.com/photo-1556157382-97eda2d62296?q=80&w=1600&auto=format&fit=crop",
    excerpt:
      "Những xu hướng mới nhất về Web, hiệu năng và trải nghiệm người dùng năm 2026.",
  },
];

const NewsPage: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>("Tất cả");
  const [displayCount, setDisplayCount] = useState<number>(6);

  const categories = ["Tất cả", "Âm nhạc", "Công nghệ", "Khởi nghiệp", "Thời trang", "Nghệ thuật"];

  const filteredNews = selectedCategory === "Tất cả"
    ? NEWS
    : NEWS.filter(n => n.category === selectedCategory);

  const displayedNews = filteredNews.slice(0, displayCount);
  const hasMore = displayCount < filteredNews.length;

  // Reset display count when category changes
  useEffect(() => {
    setDisplayCount(6);
  }, [selectedCategory]);

  const handleLoadMore = () => {
    setDisplayCount(prev => Math.min(prev + 6, filteredNews.length));
  };

  return (
    <div className="news-page">

      {/* HERO */}
      <section className="news-hero">
        <div className="glow-layer" />
        <div className="sparkles" aria-hidden>
          {Array.from({ length: 24 }).map((_, i) => (
            <span key={i} />
          ))}
        </div>
        <div className="hero-inner">
          <h1>
            Tin tức <span className="shiny">sự kiện</span>
          </h1>
          <p>
            Cập nhật những câu chuyện nổi bật, xu hướng mới và hoạt động sắp diễn ra.
          </p>
          <br />
          <div className="hero-actions">
            <a className="btn ghost" href="#featured">Khám phá ngay</a>
            <a className="btn ghost" href="#latest">Tin mới</a>
          </div>
        </div>
      </section>

      {/* TICKER */}
      <div className="news-ticker" aria-hidden>
        <div className="track">
          {"★ Nổi bật • Âm nhạc • Công nghệ • Nghệ thuật • Hội thảo • Workshop • Festival • Fashion • Startup • Lighting • Animation • ★ ".repeat(
            2
          )}
        </div>
      </div>

      {/* CATEGORY FILTER */}
      <section className="category-filter">
        <div className="filter-container">
          <h2 className="filter-title">Phân loại tin tức</h2>
          <div className="filter-buttons">
            {categories.map((cat) => (
              <button
                key={cat}
                className={`filter-btn ${selectedCategory === cat ? "active" : ""}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* GRID */}
      <section id="featured" className="news-grid">
        {displayedNews.map((n) => (
          <article key={n.id} className="news-card">
            <div className="cover">
              <img src={n.image} alt={n.title} loading="lazy" />
              {n.hot && <span className="badge">HOT</span>}
              <span className="shine" />
            </div>
            <div className="meta">
              <span className="cat">{n.category}</span>
              <span className="date">{n.date}</span>
            </div>
            <h3 className="title">{n.title}</h3>
            <p className="excerpt">{n.excerpt}</p>
            <div className="card-actions">
              <Link to={`/news/${n.id}`} className="btn small ghost">Xem chi tiết</Link>
              <button className="btn small ghost">Chia sẻ</button>
            </div>
          </article>
        ))}
      </section>

      {/* LOAD MORE BUTTON */}
      {hasMore && (
        <div className="load-more-section">
          <button className="btn load-more-btn" onClick={handleLoadMore}>
            <span>Xem thêm</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M19 9L12 16L5 9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <p className="load-more-info">
            Đang hiển thị {displayedNews.length} / {filteredNews.length} tin tức
          </p>
        </div>
      )}

      {/* LATEST STRIP */}
      <section id="latest" className="latest-strip">
        {NEWS.slice(0, 4).map((n) => (
          <Link key={n.id} to={`/news/${n.id}`} className="strip-item">
            <img src={n.image} alt="thumb" loading="lazy" />
            <div className="strip-info">
              <span className="cat">{n.category}</span>
              <span className="dot" />
              <span className="date">{n.date}</span>
            </div>
            <div className="strip-title">{n.title}</div>
          </Link>
        ))}
      </section>
    </div>
  );
};

export default NewsPage;
