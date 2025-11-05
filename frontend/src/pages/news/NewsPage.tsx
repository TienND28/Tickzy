import React, { useState } from "react";
import "./NewsPage.scss";

const NewsPage: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>("");

  const categories = [
    { id: "hoi-nghi", name: "Hội nghị", icon: "🎯" },
    { id: "workshop", name: "Workshop", icon: "💼" },
    { id: "am-nhac", name: "Âm nhạc", icon: "🎵" },
    { id: "the-thao", name: "Thể thao", icon: "⚽" },
    { id: "nghe-thuat", name: "Nghệ thuật", icon: "🎨" },
    { id: "cong-nghe", name: "Công nghệ", icon: "💻" },
  ];

  const allNews = [
    // Hội nghị
    {
      id: 1,
      title: "Hội nghị Khởi nghiệp Quốc gia 2025",
      date: "15 tháng 11, 2025",
      location: "Hà Nội",
      image:
        "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&h=400&fit=crop",
      price: "1.500.000",
      category: "Hội nghị",
      categoryId: "hoi-nghi",
      attendees: 500,
      description: "Sự kiện dành cho các startup và doanh nghiệp",
    },
    {
      id: 2,
      title: "Diễn đàn Doanh nghiệp 2025",
      date: "10 tháng 12, 2025",
      location: "TP.HCM",
      image:
        "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=600&h=400&fit=crop",
      price: "2.000.000",
      category: "Hội nghị",
      categoryId: "hoi-nghi",
      attendees: 800,
      description: "Diễn đàn trao đổi kinh nghiệm và chiến lược kinh doanh",
    },
    // Workshop
    {
      id: 3,
      title: "Workshop React & TypeScript",
      date: "20 tháng 11, 2025",
      location: "TP.HCM",
      image:
        "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&h=400&fit=crop",
      price: "500.000",
      category: "Workshop",
      categoryId: "workshop",
      attendees: 80,
      description:
        "Học lập trình với React và TypeScript từ cơ bản đến nâng cao",
    },
    {
      id: 4,
      title: "Workshop UI/UX Design",
      date: "28 tháng 11, 2025",
      location: "Đà Nẵng",
      image:
        "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=600&h=400&fit=crop",
      price: "650.000",
      category: "Workshop",
      categoryId: "workshop",
      attendees: 60,
      description:
        "Thiết kế giao diện người dùng hiện đại và trải nghiệm tối ưu",
    },
    {
      id: 5,
      title: "Workshop Marketing Digital",
      date: "05 tháng 12, 2025",
      location: "Hà Nội",
      image:
        "https://images.unsplash.com/photo-1556761175-b413da4baf72?w=600&h=400&fit=crop",
      price: "750.000",
      category: "Workshop",
      categoryId: "workshop",
      attendees: 100,
      description: "Chiến lược marketing số hóa hiệu quả cho doanh nghiệp",
    },
    // Âm nhạc
    {
      id: 6,
      title: "Music Festival 2025",
      date: "01 tháng 12, 2025",
      location: "Đà Nẵng",
      image:
        "https://images.unsplash.com/photo-1501281668745-f7f57e1463d9?w=600&h=400&fit=crop",
      price: "800.000",
      category: "Âm nhạc",
      categoryId: "am-nhac",
      attendees: 2000,
      description: "Liên hoan âm nhạc quy mô lớn với nhiều nghệ sĩ nổi tiếng",
    },
    {
      id: 7,
      title: "Jazz Night Concert",
      date: "18 tháng 11, 2025",
      location: "TP.HCM",
      image:
        "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&h=400&fit=crop",
      price: "400.000",
      category: "Âm nhạc",
      categoryId: "am-nhac",
      attendees: 300,
      description:
        "Đêm nhạc Jazz đầy cảm xúc với các nghệ sĩ trong và ngoài nước",
    },
    {
      id: 8,
      title: "EDM Party Night",
      date: "08 tháng 12, 2025",
      location: "Hà Nội",
      image:
        "https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=600&h=400&fit=crop",
      price: "600.000",
      category: "Âm nhạc",
      categoryId: "am-nhac",
      attendees: 1500,
      description: "Đêm nhạc EDM sôi động với DJ hàng đầu thế giới",
    },
    // Thể thao
    {
      id: 9,
      title: "Giải Marathon Hà Nội",
      date: "15 tháng 12, 2025",
      location: "Hà Nội",
      image:
        "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=600&h=400&fit=crop",
      price: "300.000",
      category: "Thể thao",
      categoryId: "the-thao",
      attendees: 5000,
      description: "Cuộc chạy Marathon quy mô lớn qua các địa danh Hà Nội",
    },
    {
      id: 10,
      title: "Giải Bóng đá Nghiệp dư",
      date: "22 tháng 11, 2025",
      location: "TP.HCM",
      image:
        "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=600&h=400&fit=crop",
      price: "Miễn phí",
      category: "Thể thao",
      categoryId: "the-thao",
      attendees: 200,
      description: "Giải bóng đá cộng đồng dành cho tất cả mọi người",
    },
    {
      id: 11,
      title: "Tournament Bơi lội 2025",
      date: "12 tháng 12, 2025",
      location: "Đà Nẵng",
      image:
        "https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=600&h=400&fit=crop",
      price: "200.000",
      category: "Thể thao",
      categoryId: "the-thao",
      attendees: 150,
      description:
        "Giải đấu bơi lội chuyên nghiệp với các vận động viên hàng đầu",
    },
    // Nghệ thuật
    {
      id: 12,
      title: "Triển lãm Nghệ thuật Đương đại",
      date: "25 tháng 11, 2025",
      location: "Hà Nội",
      image:
        "https://images.unsplash.com/photo-1549490349-8643362247b5?w=600&h=400&fit=crop",
      price: "350.000",
      category: "Nghệ thuật",
      categoryId: "nghe-thuat",
      attendees: 500,
      description: "Trưng bày các tác phẩm nghệ thuật đương đại độc đáo",
    },
    {
      id: 13,
      title: "Show Thời trang 2025",
      date: "20 tháng 12, 2025",
      location: "TP.HCM",
      image:
        "https://images.unsplash.com/photo-1519162808019-7de1683fa2ad?w=600&h=400&fit=crop",
      price: "1.200.000",
      category: "Nghệ thuật",
      categoryId: "nghe-thuat",
      attendees: 800,
      description: "Tuần lễ thời trang quốc tế với các nhà thiết kế hàng đầu",
    },
    {
      id: 14,
      title: "Biểu diễn Nhạc kịch",
      date: "30 tháng 11, 2025",
      location: "Hà Nội",
      image:
        "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=600&h=400&fit=crop",
      price: "550.000",
      category: "Nghệ thuật",
      categoryId: "nghe-thuat",
      attendees: 400,
      description: "Vở nhạc kịch kinh điển được dàn dựng công phu",
    },
    // Công nghệ
    {
      id: 15,
      title: "Hội thảo AI & Machine Learning",
      date: "03 tháng 12, 2025",
      location: "TP.HCM",
      image:
        "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=600&h=400&fit=crop",
      price: "1.800.000",
      category: "Công nghệ",
      categoryId: "cong-nghe",
      attendees: 300,
      description:
        "Khám phá xu hướng AI và Machine Learning với các chuyên gia hàng đầu",
    },
    {
      id: 16,
      title: "Tech Summit 2025",
      date: "18 tháng 12, 2025",
      location: "Hà Nội",
      image:
        "https://images.unsplash.com/photo-1511578314322-379afb476865?w=600&h=400&fit=crop",
      price: "2.500.000",
      category: "Công nghệ",
      categoryId: "cong-nghe",
      attendees: 1000,
      description:
        "Hội nghị công nghệ quốc tế với các công ty hàng đầu thế giới",
    },
    {
      id: 17,
      title: "Blockchain Conference",
      date: "25 tháng 12, 2025",
      location: "TP.HCM",
      image:
        "https://images.unsplash.com/photo-1639762681485-074b7f938ba0?w=600&h=400&fit=crop",
      price: "2.200.000",
      category: "Công nghệ",
      categoryId: "cong-nghe",
      attendees: 600,
      description: "Hội thảo về blockchain và tiền điện tử với các chuyên gia",
    },
  ];

  return (
    <div className="news-page">
      <div className="news-header">
        <h1>Tin tức sự kiện</h1>
        <p>Cập nhật những tin tức mới nhất về sự kiện và hoạt động</p>
      </div>
      <div className="container">
        <div className="category-filters">
          {categories.map((category) => (
            <button
              key={category.id}
              className={`category-btn ${
                selectedCategory === category.id ? "active" : ""
              }`}
              onClick={() => {
                if (selectedCategory === category.id) {
                  setSelectedCategory("");
                } else {
                  setSelectedCategory(category.id);
                }
              }}
            >
              <span className="category-icon">{category.icon}</span>
              <span className="category-name">{category.name}</span>
            </button>
          ))}
        </div>
        {selectedCategory ? (
          allNews
            .filter((n) => n.categoryId === selectedCategory)
            .map((item) => (
              <div
                key={item.id}
                className="new-card"
                style={{ padding: "1.2rem", borderRadius: "16px" }}
              >
                <img src={item.image} alt="" className="new-image" />
                <div>
                  <div className="new-title">{item.title}</div>
                  <div className="new-time">{item.date}</div>
                  <div className="new-description">{item.description}</div>
                </div>
              </div>
            ))
        ) : (
          <div>
            {categories.map((i) => (
              <div key={i.id} style={{ marginBottom: "30px" }}>
                <div className="category-title">{i.name}</div>
                <div className="new-category">
                  {allNews
                    .filter((n) => n.categoryId === i.id)
                    .splice(0, 2)
                    .map((item) => (
                      <div key={item.id} className="new-card">
                        <img src={item.image} alt="" className="new-image" />
                        <div>
                          <div className="new-title">{item.title}</div>
                          <div className="new-time">{item.date}</div>
                          <div className="new-description">
                            {item.description}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default NewsPage;
