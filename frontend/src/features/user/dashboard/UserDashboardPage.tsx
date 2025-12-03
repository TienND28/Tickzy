import React, { useMemo, useEffect, useRef, useState } from "react";
import { DollarSign, Calendar, Ticket, Star, LayoutDashboard } from "lucide-react";
import { FiMoon, FiSun } from "react-icons/fi";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import { useNavigate } from "react-router-dom";
// Đảm bảo đường dẫn import service đúng với folder của ông
import { organizerRevenueApi } from "../../../services/organizerRevenueService";
import "./UserDashboardPage.scss";

// Fix lỗi React 19 compatibility
const IconMoon = FiMoon as React.ComponentType<{ className?: string }>;
const IconSun = FiSun as React.ComponentType<{ className?: string }>;
const IconDashboard = LayoutDashboard as React.ComponentType<{ className?: string; size?: number }>;

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const barChartRef = useRef<HighchartsReact.RefObject>(null);
  const donutChartRef = useRef<HighchartsReact.RefObject>(null);
  
  const [timeFilter, setTimeFilter] = useState<string>("year");
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // --- STATE DỮ LIỆU ---
  const [stats, setStats] = useState({
    totalRevenue: 0,
    organizerShare: 0,
    totalEvents: 0,
    totalTickets: 0
  });
  const [topEvent, setTopEvent] = useState<any>(null);
  const [chartData, setChartData] = useState<{ categories: string[], data: number[] }>({ categories: [], data: [] });
  const [pieData, setPieData] = useState<{ name: string, y: number }[]>([]);
  const [topEventsList, setTopEventsList] = useState<any[]>([]);

  // 1. CHECK QUYỀN TRUY CẬP
  useEffect(() => {
    try {
      const userString = localStorage.getItem("user");
      const user = userString ? JSON.parse(userString) : null;
      if (!user || user.role !== "organizer") {
        // Tạm thời log ra thay vì redirect để ông test cho dễ
        console.warn("User is not organizer");
      }
    } catch (e) {
      console.error("Error checking user role", e);
    }
  }, [navigate]);

  // 2. FETCH DỮ LIỆU TỪ API (Đã fix lỗi TypeScript)
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const year = new Date().getFullYear();

        // A. API Tổng quan
        console.log('📊 [Dashboard] Fetching overview data...');
        const overviewRes = await organizerRevenueApi.getOverview();
        console.log('📊 [Dashboard] Overview response:', overviewRes);
        
        // Fix lỗi 'unknown': Ép kiểu (overviewRes as any)
        const overviewData = (overviewRes as any).data?.data?.total || {};
        console.log('📊 [Dashboard] Parsed overview data:', overviewData);
        
        setStats({
          totalRevenue: overviewData.totalRevenue || 0,
          organizerShare: overviewData.totalOrganizerShare || 0,
          totalEvents: overviewData.totalEvents || 0,
          totalTickets: overviewData.totalTicketsSold || 0
        });

        // B. API Sự kiện (Lấy Top & Danh sách)
        console.log('📊 [Dashboard] Fetching events data...');
        const eventsRes = await organizerRevenueApi.getOrganizerEventRevenues({
          page: 1, limit: 10, sortBy: 'totalRevenue', sortOrder: 'desc'
        });
        console.log('📊 [Dashboard] Events response:', eventsRes);
        
        // Fix lỗi property missing: Hàm này giờ đã có trong service
        const events = (eventsRes as any).data?.data?.eventRevenues || [];
        console.log('📊 [Dashboard] Parsed events:', events);
        setTopEventsList(events);

        if (events.length > 0) {
          setTopEvent(events[0]);
          // Map data cho Pie Chart (Top 5)
          const pieMap = events.slice(0, 5).map((ev: any) => ({
            name: ev.eventId?.name || "Unknown",
            y: ev.totalRevenue
          }));
          setPieData(pieMap);
        }

        // C. API Biểu đồ cột (Monthly)
        console.log('📊 [Dashboard] Fetching monthly data...');
        const monthlyRes = await organizerRevenueApi.getMonthly(year);
        console.log('📊 [Dashboard] Monthly response:', monthlyRes);
        
        const months = (monthlyRes as any).data?.data?.monthlyData || [];
        console.log('📊 [Dashboard] Parsed months:', months);
        
        setChartData({
          categories: months.map((m: any) => `T${m.month}`),
          data: months.map((m: any) => m.totalRevenue / 1000000) // Đổi sang đơn vị Triệu
        });

      } catch (error: any) {
        console.error("❌ [Dashboard] Failed to fetch dashboard data:", error);
        console.error("❌ [Dashboard] Error details:", {
          message: error?.message,
          response: error?.response?.data,
          status: error?.response?.status,
          url: error?.config?.url
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [timeFilter]);

  // --- CÁC HIỆU ỨNG UI (Dark mode, Resize) ---
  useEffect(() => {
    const checkDarkMode = () => {
      const theme = document.documentElement.getAttribute('data-theme');
      setIsDarkMode(theme === 'dark');
    };
    checkDarkMode();
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleResize = () => {
      barChartRef.current?.chart.reflow();
      donutChartRef.current?.chart.reflow();
    };
    window.addEventListener('resize', handleResize);
    const timeoutId = setTimeout(handleResize, 450);
    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(timeoutId);
    };
  }, []);

  // --- CONFIG BIỂU ĐỒ & UI ---
  const statsCards = [
    {
      id: "revenue",
      title: "Tổng Doanh Thu",
      value: new Intl.NumberFormat('vi-VN').format(stats.totalRevenue),
      currency: "₫",
      subtitle: `Thực tế: ${new Intl.NumberFormat('vi-VN').format(stats.organizerShare)} ₫`,
      icon: <DollarSign size={28} />,
      color: "#667eea",
    },
    {
      id: "events",
      title: "Tổng Số Sự Kiện",
      value: stats.totalEvents,
      icon: <Calendar size={28} />,
      color: "#10b981",
    },
    {
      id: "tickets",
      title: "Vé Đã Bán",
      value: stats.totalTickets,
      icon: <Ticket size={28} />,
      color: "#f59e0b",
    },
    {
      id: "featured",
      title: "Sự Kiện Nổi Bật",
      value: topEvent ? topEvent.eventId?.name : "Chưa có",
      subtitle: topEvent ? `Doanh Thu ${new Intl.NumberFormat('vi-VN', {notation: "compact"}).format(topEvent.totalRevenue)} ₫` : "",
      icon: <Star size={28} />,
      color: "#ec4899",
    },
  ];

  const barChartOptions = useMemo(() => {
    const textColor = isDarkMode ? "#ffffff" : "#6b7280";
    const lineColor = isDarkMode ? "rgba(255, 255, 255, 0.2)" : "#e5e7eb";
    const gridLineColor = isDarkMode ? "rgba(255, 255, 255, 0.1)" : "rgba(229, 231, 235, 0.5)";

    return {
      chart: { type: "column", height: 400, backgroundColor: "transparent" },
      title: { text: null },
      xAxis: {
        categories: chartData.categories,
        labels: { style: { color: textColor } },
        lineColor: lineColor
      },
      yAxis: {
        title: { text: null },
        labels: { style: { color: textColor }, formatter: function() { return (this as any).value + "M"; } },
        gridLineColor: gridLineColor
      },
      legend: { enabled: false },
      tooltip: {
        backgroundColor: isDarkMode ? "rgba(42, 42, 42, 0.95)" : "rgba(255, 255, 255, 0.95)",
        style: { color: isDarkMode ? "#ffffff" : "#1f2937" },
        formatter: function() { return `<b>${(this as any).x}</b><br/>Doanh thu: <b>${(this as any).y}M ₫</b>`; }
      },
      plotOptions: {
        column: {
          borderRadius: 4,
          color: {
            linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
            stops: [[0, "#764ba2"], [1, "#a78bfa"]]
          }
        }
      },
      series: [{ name: "Doanh thu", data: chartData.data }],
      credits: { enabled: false }
    };
  }, [chartData, isDarkMode]);

  const donutChartOptions = useMemo(() => {
    const textColor = isDarkMode ? "#ffffff" : "#6b7280";
    const colors = ["#ef4444", "#f97316", "#10b981", "#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899", "#fbbf24"];

    return {
      chart: { type: "pie", height: 400, backgroundColor: "transparent" },
      title: { text: null },
      tooltip: {
        pointFormat: "{series.name}: <b>{point.percentage:.1f}%</b><br/>Doanh thu: <b>{point.y} đ</b>"
      },
      plotOptions: {
        pie: {
          innerSize: "50%",
          allowPointSelect: true,
          cursor: "pointer",
          dataLabels: { enabled: false },
          showInLegend: true,
          colors: colors 
        }
      },
      legend: {
        itemStyle: { color: textColor },
        layout: "horizontal",
        verticalAlign: "bottom"
      },
      series: [{ name: "Doanh thu", data: pieData }],
      credits: { enabled: false }
    };
  }, [pieData, isDarkMode]);

  if (isLoading) return <div className="p-10 text-center">Đang tải dữ liệu...</div>;

  return (
    <div className="dashboard-page">
      <div className="dashboard-header-bar">
        <div className="header-left">
          <div className="header-icon-wrapper">
            <IconDashboard className="header-icon" size={24} />
          </div>
          <div className="header-text">
            <h1 className="page-title">Tổng quan</h1>
            <p className="page-description">Xem thống kê và phân tích tổng quan về hoạt động của bạn</p>
          </div>
        </div>
        <div className="header-actions">
          <button 
            type="button" 
            className="header-action-btn"
            onClick={() => {
              setIsDarkMode(!isDarkMode);
              document.documentElement.setAttribute('data-theme', !isDarkMode ? 'dark' : 'light');
            }}
          >
            {isDarkMode ? <IconSun className="action-icon" /> : <IconMoon className="action-icon" />}
          </button>
        </div>
      </div>

      {/* STATS GRID */}
      <div className="stats-section">
        <h2 className="section-title">Thống kê tổng quan</h2>
        <div className="stats-grid">
          {statsCards.map((stat) => (
            <div key={stat.id} className="stat-card" style={{ "--card-color": stat.color } as React.CSSProperties}>
              <div className="stat-icon">{stat.icon}</div>
              <div className="stat-content">
                <h3 className="stat-title">{stat.title}</h3>
                <div className="stat-value-wrapper">
                  <span className="stat-value">{stat.value}</span>
                  {stat.currency && <span className="stat-currency">{stat.currency}</span>}
                </div>
                {stat.subtitle && <p className="stat-subtitle">{stat.subtitle}</p>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CHARTS */}
      <div className="charts-section">
        <div className="chart-container chart-large">
          <div className="chart-header">
            <div>
              <h2 className="chart-title">Biến động doanh thu</h2>
              <div className="chart-subtitle">Doanh thu theo thời gian</div>
            </div>
            <select className="time-filter" value={timeFilter} onChange={(e) => setTimeFilter(e.target.value)}>
              <option value="year">Năm nay</option>
            </select>
          </div>
          <HighchartsReact ref={barChartRef} highcharts={Highcharts} options={barChartOptions} />
        </div>

        <div className="chart-container chart-small">
          <div className="chart-header">
            <div>
              <h2 className="chart-title">Cơ cấu doanh thu</h2>
              <div className="chart-subtitle">Phân bổ doanh thu theo sự kiện</div>
            </div>
          </div>
          <HighchartsReact ref={donutChartRef} highcharts={Highcharts} options={donutChartOptions} />
        </div>
      </div>

      {/* TABLE */}
      <div className="events-table-section">
        <h2 className="section-title">Sự kiện hàng đầu theo doanh thu</h2>
        <div className="events-table-container">
          <table className="events-table">
            <thead>
              <tr>
                <th>Sự Kiện</th>
                <th>Trạng Thái</th>
                <th>Vé Đã Bán</th>
                <th>Doanh Thu</th>
              </tr>
            </thead>
            <tbody>
              {topEventsList.map((event) => (
                <tr key={event._id}>
                  <td>
                    <div className="event-name-cell">
                      <span className="event-name">{event.eventId?.name || "Unknown Event"}</span>
                      <span className="event-id text-xs text-gray-400">{event.eventId?._id}</span>
                    </div>
                  </td>
                  <td>
                    <span className={`status-badge ${event.totalTicketsSold > 0 ? "hot" : "stable"}`}>
                      {event.totalTicketsSold > 0 ? "Active" : "New"}
                    </span>
                  </td>
                  <td className="tickets-sold">{event.totalTicketsSold}</td>
                  <td className="revenue">{new Intl.NumberFormat('vi-VN').format(event.totalRevenue)} ₫</td>
                </tr>
              ))}
              {topEventsList.length === 0 && (
                <tr><td colSpan={4} className="text-center p-4">Chưa có dữ liệu sự kiện</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;