import { Calendar, MapPin } from "lucide-react";
import { useNavigate } from "react-router-dom";
import "./event-detail.scss";

const EventDetail = () => {
  const navigate = useNavigate();
  return (
    <div className="event-infor-container">
      <div className="wrapper">
        <div className="event-infor-main">
          <div>
            <div className="title">
              [CAT&MOUSE] CA SĨ HƯƠNG TRÀM - ĐÊM BALLAD TAN CHẢY TRÁI TIM
            </div>
            <div className="flex event-date">
              <div style={{ fontSize: "15px" }}>
                <Calendar size={15} />
              </div>
              <div>20:00 - 23:00, 09 tháng 11, 2025</div>
            </div>
            <div className="flex">
              <div style={{ fontSize: "15px" }}>
                <MapPin size={15} />
              </div>
              <div className="event-date">
                <div style={{ marginBottom: "10px" }}>Cat&Mouse Live Music</div>
                <div>
                  37B Phạm Ngọc Thạch, Phường Võ Thị Sáu, Quận 3, Thành Phố Hồ
                  Chí Minh
                </div>
              </div>
            </div>
          </div>
          <div style={{ marginTop: "20px" }}>
            <div>
              <span
                style={{
                  fontSize: "18px",
                  fontWeight: "bold",
                  marginRight: "8px",
                }}
              >
                Giá từ
              </span>
              <span style={{ fontSize: "24px", fontWeight: "bold" }}>
                600.000 đ
              </span>
            </div>
            <button 
              className="event-button"
              onClick={() => navigate("/checkout", {
                state: {
                  eventInfo: {
                    id: "",
                    title: "[CAT&MOUSE] CA SĨ HƯƠNG TRÀM - ĐÊM BALLAD TAN CHẢY TRÁI TIM",
                    date: "20:00 - 23:00, 09 tháng 11, 2025",
                    location: "Cat&Mouse Live Music",
                    address: "37B Phạm Ngọc Thạch, Phường Võ Thị Sáu, Quận 3, Thành Phố Hồ Chí Minh",
                    poster: "https://salt.tkbcdn.com/ts/ds/a7/89/e1/c0861f1bad6aca58bf302fc18f346390.png"
                  },
                  ticketInfo: {
                    type: "VÉ TIÊU CHUẨN",
                    price: 600000,
                    quantity: 1
                  }
                }
              })}
            >
              <span>Mua ngay</span>
            </button>
          </div>
        </div>
        <div>
          <img
            className="event-image"
            src="https://salt.tkbcdn.com/ts/ds/a7/89/e1/c0861f1bad6aca58bf302fc18f346390.png"
            alt="event-image"
          />
        </div>
      </div>
      <div style={{ display: "flex", columnGap: "20px" }}>
        <div style={{ flex: 3 }}>
          {/* text editor */}
          <div className="event-introduce">
            <div className="title">Giới thiệu</div>
            <div style={{ fontSize: "14px" }}>
              Với không gian được đầu tư hệ thống ánh sáng - âm thanh đẳng cấp
              quốc tế với sức chứa lên đến 350 người, cùng quầy bar phục vụ
              cocktail pha chế độc đáo bởi bartender chuyên nghiệp. Mùa cuối
              năm, liệu bạn đã sẵn sàng để tâm hồn đắm mình trong giai điệu, để
              trái tim tan chảy bởi giọng hát cảm xúc của Hương Tràm vào 20g00 -
              9/11/2025 (Chủ nhật) tại Cat&Mouse? Với những ca khúc quen thuộc
              đạt hàng trăm triệu lượt xem như “Duyên mình lỡ”, “Em gái mưa”,
              “Cho em gần anh thêm chút nữa”,... kết hợp với hệ thống âm thanh
              Adamson chuẩn quốc tế của Cat&Mouse sẽ tạo nên một đêm diễn sâu
              lắng và khó quên dành cho bạn. Sơ đồ sự kiện
            </div>
          </div>

          <div className="ticket-infor">
            <div style={{ marginBottom: "12px" }}>Thông tin vé</div>
            <div className="flex-justify-between border-bottom">
              <div>STANDARD 2</div>
              <div>600.000 đ</div>
            </div>
            <div className="flex-justify-between border-bottom">
              <div>STANDARD 1</div>
              <div>800.000 đ</div>
            </div>
            <div className="flex-justify-between border-bottom">
              <div>VIP</div>
              <div>1.100.000 đ</div>
            </div>
            <div className="flex-justify-between border-bottom">
              <div>SUPER VIP</div>
              <div>1.300.000 đ</div>
            </div>
          </div>
        </div>
        {/* releate */}
        <div style={{ flex: 1 }}>
          <div
            style={{
              marginBottom: "12px",
              fontSize: "16px",
              fontWeight: "bold",
            }}
          >
            Có thể bạn sẽ thích
          </div>
          <img
            style={{ width: "100%", marginBottom: "8px" }}
            src="https://salt.tkbcdn.com/ts/ds/ab/b2/e3/ef7a4391d702c4e9cd6fda7403325451.png"
            alt=""
          />
          <img
            style={{ width: "100%", marginBottom: "8px" }}
            src="https://salt.tkbcdn.com/ts/ds/0f/f1/68/b57f2a3ecd1a9e516e8d1587c34fcc6e.png"
            alt=""
          />
        </div>
      </div>
    </div>
  );
};

export default EventDetail;
