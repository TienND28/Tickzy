import React, { useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import "./NewsDetailPage.scss";

type NewsDetail = {
    id: string;
    title: string;
    date: string;
    category: string;
    image: string;
    author: string;
    readTime: string;
    content: string[];
    tags: string[];
    relatedNews: {
        id: string;
        title: string;
        image: string;
        category: string;
    }[];
};

const NEWS_DETAILS: { [key: string]: NewsDetail } = {
    "1": {
        id: "1",
        title: "Music Festival 2025 bùng nổ trở lại",
        date: "07/11/2025",
        category: "Âm nhạc",
        image: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?q=80&w=1600&auto=format&fit=crop",
        author: "Minh Nguyễn",
        readTime: "5 phút đọc",
        content: [
            "Music Festival 2025 đã chính thức công bố sẽ quay trở lại vào tháng 12 này với quy mô hoành tráng hơn bao giờ hết. Đây là sự kiện âm nhạc được mong đợi nhất trong năm, tập hợp những nghệ sĩ hàng đầu trong và ngoài nước.",
            "Với chủ đề 'Resonance - Âm vang', festival năm nay hứa hẹn mang đến những trải nghiệm âm nhạc đa dạng từ EDM, Hip-hop, R&B cho đến Indie và Rock. Đặc biệt, hệ thống âm thanh và ánh sáng được đầu tư mạnh tay với công nghệ tiên tiến nhất hiện nay.",
            "Line-up năm nay bao gồm những cái tên đình đám như DJ Snake, Armin van Buuren, và các nghệ sĩ Việt Nam nổi tiếng như Sơn Tùng M-TP, Hoàng Thùy Linh, và Binz. Ngoài ra còn có sự góp mặt của nhiều nghệ sĩ underground đầy tài năng.",
            "Vé cho festival đã chính thức mở bán từ ngày 10/11 với 3 loại: General Admission (1.500.000đ), VIP (3.500.000đ), và Premium (7.000.000đ). Số lượng có hạn nên khán giả cần nhanh tay đặt vé.",
            "Ban tổ chức cũng đặc biệt chú trọng đến vấn đề an ninh và môi trường. Sự kiện cam kết zero waste với các hoạt động tái chế và sử dụng năng lượng xanh. Đội ngũ bảo vệ và y tế cũng được tăng cường để đảm bảo an toàn tuyệt đối cho khán giả.",
        ],
        tags: ["Music Festival", "Âm nhạc", "Sự kiện", "Concert", "EDM"],
        relatedNews: [
            {
                id: "2",
                title: "Tech Summit: AI & Future",
                image: "https://images.unsplash.com/photo-1531297484001-80022131f5a1?q=80&w=1600&auto=format&fit=crop",
                category: "Công nghệ"
            },
            {
                id: "4",
                title: "Fashion Week – Shine in Gold",
                image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=1600&auto=format&fit=crop",
                category: "Thời trang"
            },
            {
                id: "5",
                title: "Art Expo – Lights & Motion",
                image: "https://images.unsplash.com/photo-1561214115-f2f134cc4912?q=80&w=1600&auto=format&fit=crop",
                category: "Nghệ thuật"
            }
        ]
    },
    "2": {
        id: "2",
        title: "Tech Summit: AI & Future",
        date: "15/11/2025",
        category: "Công nghệ",
        image: "https://images.unsplash.com/photo-1531297484001-80022131f5a1?q=80&w=1600&auto=format&fit=crop",
        author: "Hải Đăng",
        readTime: "7 phút đọc",
        content: [
            "Tech Summit 2025 với chủ đề 'AI & Future' sẽ là nơi quy tụ những bộ óc sáng giá nhất trong ngành công nghệ. Sự kiện diễn ra trong 2 ngày 15-16/11 tại Trung tâm Hội nghị Quốc gia với hơn 5000 người tham dự.",
            "Hội thảo năm nay tập trung vào 4 mảng chính: AI & Machine Learning, Blockchain & Web3, Cloud Computing, và Cybersecurity. Các diễn giả là CEO và CTO từ các công ty công nghệ hàng đầu thế giới như Google, Microsoft, Amazon, và các startup unicorn từ Đông Nam Á.",
            "Đặc biệt, có phần demo trực tiếp các sản phẩm AI đột phá như ChatGPT-5, AI Vision, và các công cụ tự động hóa doanh nghiệp. Người tham dự sẽ có cơ hội trải nghiệm hands-on và networking với các chuyên gia.",
            "Bên cạnh các buổi talk, còn có workshop chuyên sâu về Data Science, AI Development, và DevOps. Các bạn sinh viên và developer có thể tham gia miễn phí với 500 suất học bổng được tài trợ bởi các doanh nghiệp.",
            "Đăng ký tham dự đã mở từ đầu tháng 10 và đang trong giai đoạn cuối với số lượng vé còn lại rất hạn chế. Ticket bao gồm cả 2 ngày hội thảo, lunch, và networking dinner với các CEO và investors.",
        ],
        tags: ["AI", "Công nghệ", "Tech Summit", "Machine Learning", "Innovation"],
        relatedNews: [
            {
                id: "1",
                title: "Music Festival 2025 bùng nổ trở lại",
                image: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?q=80&w=1600&auto=format&fit=crop",
                category: "Âm nhạc"
            },
            {
                id: "3",
                title: "Startup Talk: Gọi vốn Series A",
                image: "https://images.unsplash.com/photo-1532614338840-ab30cf10ed36?q=80&w=1600&auto=format&fit=crop",
                category: "Khởi nghiệp"
            },
            {
                id: "6",
                title: "Digital Marketing Summit",
                image: "https://images.unsplash.com/photo-1557804506-669a67965ba0?q=80&w=1600&auto=format&fit=crop",
                category: "Marketing"
            }
        ]
    },
    "3": {
        id: "3",
        title: "Startup Talk: Gọi vốn Series A",
        date: "22/11/2025",
        category: "Khởi nghiệp",
        image: "https://images.unsplash.com/photo-1532614338840-ab30cf10ed36?q=80&w=1600&auto=format&fit=crop",
        author: "Thu Hà",
        readTime: "6 phút đọc",
        content: [
            "Sự kiện Startup Talk tháng này sẽ tập trung vào chủ đề nóng: Gọi vốn Series A trong bối cảnh thị trường khó khăn. Các diễn giả là những founder đã thành công trong việc raise capital từ các quỹ đầu tư hàng đầu.",
            "Trong phiên talk, các founder sẽ chia sẻ toàn bộ hành trình từ việc chuẩn bị pitch deck, tìm kiếm investors, thương lượng deal terms, cho đến việc close deal. Đây là những kinh nghiệm thực tế vô cùng quý giá cho các startup đang trong giai đoạn tìm kiếm vốn.",
            "Đặc biệt, sẽ có phần Q&A trực tiếp với 5 VCs từ các quỹ lớn như Sequoia, 500 Startups, Golden Gate Ventures. Đây là cơ hội hiếm có để các startup có thể pitch trực tiếp và nhận feedback từ investors.",
            "Ngoài ra, sự kiện còn có phần networking với hơn 200 founders, investors, và professionals trong hệ sinh thái startup. Đây là môi trường lý tưởng để xây dựng mối quan hệ và tìm kiếm cơ hội hợp tác.",
            "Vé tham dự được mở bán với giá ưu đãi cho các startup đang hoạt động. Early bird giảm 30% cho 100 vé đầu tiên. Sự kiện sẽ được tổ chức tại coworking space The Hive vào 18h00 ngày 22/11.",
        ],
        tags: ["Startup", "Khởi nghiệp", "Gọi vốn", "Series A", "Investment"],
        relatedNews: [
            {
                id: "2",
                title: "Tech Summit: AI & Future",
                image: "https://images.unsplash.com/photo-1531297484001-80022131f5a1?q=80&w=1600&auto=format&fit=crop",
                category: "Công nghệ"
            },
            {
                id: "6",
                title: "Digital Marketing Summit",
                image: "https://images.unsplash.com/photo-1557804506-669a67965ba0?q=80&w=1600&auto=format&fit=crop",
                category: "Marketing"
            },
            {
                id: "1",
                title: "Music Festival 2025 bùng nổ trở lại",
                image: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?q=80&w=1600&auto=format&fit=crop",
                category: "Âm nhạc"
            }
        ]
    },
    "4": {
        id: "4",
        title: "Fashion Week – Shine in Gold",
        date: "30/11/2025",
        category: "Thời trang",
        image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=1600&auto=format&fit=crop",
        author: "Linh Chi",
        readTime: "5 phút đọc",
        content: [
            "Fashion Week Việt Nam 2025 trở lại với concept 'Shine in Gold', tôn vinh vẻ đẹp rực rỡ và sang trọng của chất liệu ánh kim. Đây là tuần lễ thời trang quy mô lớn nhất năm với sự góp mặt của hơn 30 nhà thiết kế trong và ngoài nước.",
            "Sàn diễn chính sẽ diễn ra tại Trung tâm Hội nghị Quốc gia với 5 show lớn từ các NTK hàng đầu như Công Trí, Đỗ Mạnh Cường, Adrian Anh Tuấn, và các tên tuổi quốc tế từ Milan, Paris, New York.",
            "Bộ sưu tập năm nay tập trung vào xu hướng metallic, sequins, và các chất liệu phản quang, tạo nên những bộ cánh lộng lẫy hoàn hảo cho mùa lễ hội cuối năm. Ngoài ra còn có các collection về sustainable fashion và upcycling.",
            "Không chỉ là nơi trình diễn thời trang, Fashion Week còn có khu vực exhibition với các brand thời trang độc lập, workshop về styling và makeup, cùng các buổi talk về xu hướng thời trang 2026.",
            "Vé tham dự được chia làm nhiều hạng từ Standard, Premium đến VIP với những đặc quyền khác nhau. VIP ticket bao gồm ghế hàng đầu, meet & greet với các NTK, và gift bag trị giá hơn 10 triệu đồng.",
        ],
        tags: ["Fashion Week", "Thời trang", "Show diễn", "NTK", "Runway"],
        relatedNews: [
            {
                id: "5",
                title: "Art Expo – Lights & Motion",
                image: "https://images.unsplash.com/photo-1561214115-f2f134cc4912?q=80&w=1600&auto=format&fit=crop",
                category: "Nghệ thuật"
            },
            {
                id: "1",
                title: "Music Festival 2025 bùng nổ trở lại",
                image: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?q=80&w=1600&auto=format&fit=crop",
                category: "Âm nhạc"
            },
            {
                id: "6",
                title: "Digital Marketing Summit",
                image: "https://images.unsplash.com/photo-1557804506-669a67965ba0?q=80&w=1600&auto=format&fit=crop",
                category: "Marketing"
            }
        ]
    },
    "5": {
        id: "5",
        title: "Art Expo – Lights & Motion",
        date: "05/12/2025",
        category: "Nghệ thuật",
        image: "https://images.unsplash.com/photo-1561214115-f2f134cc4912?q=80&w=1600&auto=format&fit=crop",
        author: "Quang Minh",
        readTime: "6 phút đọc",
        content: [
            "Triển lãm nghệ thuật Lights & Motion sẽ mở cửa từ ngày 5/12 tại Bảo tàng Mỹ thuật Thành phố. Đây là triển lãm nghệ thuật đương đại quy mô lớn nhất năm với sự tham gia của hơn 50 nghệ sĩ từ 15 quốc gia.",
            "Chủ đề của triển lãm xoay quanh mối quan hệ giữa ánh sáng và chuyển động trong nghệ thuật. Các tác phẩm trưng bày bao gồm installation art, video art, kinetic sculpture, và interactive media art sử dụng công nghệ LED, projection mapping, và AI.",
            "Điểm nhấn của triển lãm là tác phẩm Digital Dreams của nghệ sĩ Nhật Bản Takashi Murakami - một installation ánh sáng khổng lồ tương tác với người xem thông qua sensors và AI. Ngoài ra còn có các tác phẩm đặc sắc từ các nghệ sĩ Việt Nam như Tiffany Chung, Nguyễn Phan Chánh.",
            "Triển lãm còn có các chương trình đi kèm như artist talk, workshop về digital art, và guided tour bởi curator. Đặc biệt, vào mỗi tối thứ 6 sẽ có performance art kết hợp với live music tạo nên không gian nghệ thuật đa giác quan.",
            "Vé vào cửa được bán tại chỗ hoặc đặt trước online. Sinh viên và học sinh được giảm 50%. Triển lãm mở cửa từ 9h-21h hàng ngày và sẽ kéo dài đến hết tháng 2 năm 2026.",
        ],
        tags: ["Art Expo", "Nghệ thuật", "Triển lãm", "Digital Art", "Installation"],
        relatedNews: [
            {
                id: "4",
                title: "Fashion Week – Shine in Gold",
                image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=1600&auto=format&fit=crop",
                category: "Thời trang"
            },
            {
                id: "1",
                title: "Music Festival 2025 bùng nổ trở lại",
                image: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?q=80&w=1600&auto=format&fit=crop",
                category: "Âm nhạc"
            },
            {
                id: "2",
                title: "Tech Summit: AI & Future",
                image: "https://images.unsplash.com/photo-1531297484001-80022131f5a1?q=80&w=1600&auto=format&fit=crop",
                category: "Công nghệ"
            }
        ]
    },
    "6": {
        id: "6",
        title: "Digital Marketing Summit",
        date: "10/12/2025",
        category: "Marketing",
        image: "https://images.unsplash.com/photo-1557804506-669a67965ba0?q=80&w=1600&auto=format&fit=crop",
        author: "Phương Anh",
        readTime: "5 phút đọc",
        content: [
            "Digital Marketing Summit 2025 sẽ quy tụ những chuyên gia marketing hàng đầu để chia sẻ về xu hướng và chiến lược marketing trong kỷ nguyên AI. Sự kiện diễn ra trong 1 ngày với 4 phiên chính và 8 workshop chuyên sâu.",
            "Các chủ đề hot được đề cập bao gồm: AI trong Content Marketing, TikTok Marketing Strategy, Influencer Marketing ROI, Performance Marketing, SEO 2026, và Email Marketing Automation. Diễn giả là CMO từ các công ty lớn như Unilever, Coca-Cola, Grab, Shopee.",
            "Đặc biệt, sẽ có phần case study thực tế từ các campaign triệu view, cách build personal brand từ 0, và chiến lược content viral trên các nền tảng social media. Người tham dự sẽ học được những insights và tactics có thể apply ngay.",
            "Ngoài các buổi talk chính, còn có khu vực expo với hơn 30 gian hàng từ các agency, martech platform, và tools. Đây là cơ hội tuyệt vời để networking và tìm hiểu các giải pháp mới cho doanh nghiệp.",
            "Vé được chia làm 3 loại: Basic (500k), Premium (1.2M bao gồm lunch và workshop), All-Access (2.5M full access và networking dinner). Early bird giảm 20% cho 200 vé đầu tiên.",
        ],
        tags: ["Digital Marketing", "Marketing", "Summit", "Social Media", "AI Marketing"],
        relatedNews: [
            {
                id: "2",
                title: "Tech Summit: AI & Future",
                image: "https://images.unsplash.com/photo-1531297484001-80022131f5a1?q=80&w=1600&auto=format&fit=crop",
                category: "Công nghệ"
            },
            {
                id: "3",
                title: "Startup Talk: Gọi vốn Series A",
                image: "https://images.unsplash.com/photo-1532614338840-ab30cf10ed36?q=80&w=1600&auto=format&fit=crop",
                category: "Khởi nghiệp"
            },
            {
                id: "1",
                title: "Music Festival 2025 bùng nổ trở lại",
                image: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?q=80&w=1600&auto=format&fit=crop",
                category: "Âm nhạc"
            }
        ]
    }
};

const NewsDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const news = id ? NEWS_DETAILS[id] : null;

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [id]);

    if (!news) {
        return (
            <div className="news-detail-page not-found">
                <div className="not-found-content">
                    <h1>Không tìm thấy tin tức</h1>
                    <button className="btn primary" onClick={() => navigate("/news")}>
                        Quay lại trang tin tức
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="news-detail-page">
            {/* HERO */}
            <section className="detail-hero">
                <div className="hero-bg">
                    <img src={news.image} alt={news.title} />
                    <div className="overlay" />
                </div>
                <div className="hero-content">
                    <div className="breadcrumb">
                        <Link to="/news">Tin tức</Link>
                        <span className="separator">›</span>
                        <span className="current">{news.category}</span>
                    </div>
                    <span className="category-badge">{news.category}</span>
                    <h1 className="title">{news.title}</h1>
                    <div className="meta-info">
                        <div className="meta-item">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M20 21V19C20 17.9391 19.5786 16.9217 18.8284 16.1716C18.0783 15.4214 17.0609 15 16 15H8C6.93913 15 5.92172 15.4214 5.17157 16.1716C4.42143 16.9217 4 17.9391 4 19V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M12 11C14.2091 11 16 9.20914 16 7C16 4.79086 14.2091 3 12 3C9.79086 3 8 4.79086 8 7C8 9.20914 9.79086 11 12 11Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            <span>{news.author}</span>
                        </div>
                        <div className="meta-item">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M8 2V5M16 2V5M3.5 9.09H20.5M21 8.5V17C21 20 19.5 22 16 22H8C4.5 22 3 20 3 17V8.5C3 5.5 4.5 3.5 8 3.5H16C19.5 3.5 21 5.5 21 8.5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            <span>{news.date}</span>
                        </div>
                        <div className="meta-item">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M12 6V12L16 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            <span>{news.readTime}</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* CONTENT */}
            <section className="detail-content">
                <article className="article-body">
                    {news.content.map((paragraph, index) => (
                        <p key={index}>{paragraph}</p>
                    ))}
                </article>

                {/* TAGS */}
                <div className="tags-section">
                    <h4>Tags</h4>
                    <div className="tags">
                        {news.tags.map((tag, index) => (
                            <span key={index} className="tag">#{tag}</span>
                        ))}
                    </div>
                </div>

                {/* SHARE */}
                <div className="share-section">
                    <h4>Chia sẻ bài viết</h4>
                    <div className="share-buttons">
                        <button className="share-btn facebook">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                            </svg>
                            Facebook
                        </button>
                        <button className="share-btn twitter">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
                            </svg>
                            Twitter
                        </button>
                        <button className="share-btn linkedin">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                            </svg>
                            LinkedIn
                        </button>
                        <button className="share-btn copy">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            Copy Link
                        </button>
                    </div>
                </div>
            </section>

            {/* RELATED NEWS */}
            <section className="related-news">
                <h2>Tin tức liên quan</h2>
                <div className="related-grid">
                    {news.relatedNews.map((related) => (
                        <Link key={related.id} to={`/news/${related.id}`} className="related-card">
                            <div className="related-image">
                                <img src={related.image} alt={related.title} />
                                <div className="image-overlay" />
                            </div>
                            <div className="related-info">
                                <span className="related-category">{related.category}</span>
                                <h3 className="related-title">{related.title}</h3>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>

            {/* BACK TO NEWS */}
            <div className="back-section">
                <button className="btn back-btn" onClick={() => navigate("/news")}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Quay lại trang tin tức
                </button>
            </div>
        </div>
    );
};

export default NewsDetailPage;
