import React, { useMemo, useEffect, useRef, useState } from "react";
import { DollarSign, Calendar, Ticket, Star, LayoutDashboard } from "lucide-react";
import { FiMoon, FiSun } from "react-icons/fi";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import "./UserDashboardPage.scss";

// Type assertion for React 19 compatibility
const IconMoon = FiMoon as React.ComponentType<{ className?: string }>;
const IconSun = FiSun as React.ComponentType<{ className?: string }>;
const IconDashboard = LayoutDashboard as React.ComponentType<{ className?: string; size?: number }>;

const DashboardPage: React.FC = () => {
  const barChartRef = useRef<HighchartsReact.RefObject>(null);
  const donutChartRef = useRef<HighchartsReact.RefObject>(null);
  const [timeFilter, setTimeFilter] = useState<string>("all");
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Check for dark mode and sync with document
  useEffect(() => {
    const checkDarkMode = () => {
      const theme = document.documentElement.getAttribute('data-theme');
      const isDark = theme === 'dark';
      setIsDarkMode(isDark);
    };

    // Check initial theme
    checkDarkMode();

    // Listen for theme changes from other components
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });

    return () => observer.disconnect();
  }, []);

  // Reflow charts on window resize
  useEffect(() => {
    const handleResize = () => {
      if (barChartRef.current?.chart) {
        barChartRef.current.chart.reflow();
      }
      if (donutChartRef.current?.chart) {
        donutChartRef.current.chart.reflow();
      }
    };

    window.addEventListener('resize', handleResize);
    // Also reflow after a short delay to handle sidebar collapse (400ms transition + 50ms buffer)
    const timeoutId = setTimeout(handleResize, 450);

    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(timeoutId);
    };
  }, []);

  // Mock data - Stats (sẽ được thay thế bằng API call)
  const stats = [
    {
      id: "revenue",
      title: "Tổng Doanh Thu",
      value: "414.860.000",
      currency: "₫",
      subtitle: "Thực tế (20%) 337.868.000 ₫",
      icon: <DollarSign size={28} />,
      color: "#667eea",
    },
    {
      id: "events",
      title: "Tổng Số Sự Kiện",
      value: "5",
      icon: <Calendar size={28} />,
      color: "#10b981",
    },
    {
      id: "tickets",
      title: "Vé Đã Mua",
      value: "+51",
      icon: <Ticket size={28} />,
      color: "#f59e0b",
    },
    {
      id: "featured",
      title: "Sự Kiện Nổi Bật",
      value: "FPT 37",
      subtitle: "Doanh Thu 96.000.000 ₫",
      icon: <Star size={28} />,
      color: "#ec4899",
    },
  ];

  // Mock data - Revenue Fluctuation (Bar Chart) - Match với hình (chỉ 8 dates)
  const revenueFluctuationData = useMemo(() => {
    // Base data - tất cả dates
    const allDates = [
      "18/07/2025",
      "21/07/2025", 
      "24/07/2025",
      "26/07/2025",
      "29/07/2025",
      "15/08/2025",
      "04/09/2025",
      "07/09/2025"
    ];
    
    const allRevenues = [
      25,  // 18/07/2025
      30,  // 21/07/2025
      320, // 24/07/2025 - spike cao
      20,  // 26/07/2025
      15,  // 29/07/2025
      18,  // 15/08/2025
      22,  // 04/09/2025
      28   // 07/09/2025
    ];

    // Filter data based on timeFilter
    let dates = allDates;
    let revenues = allRevenues;

    if (timeFilter === "month") {
      // Tháng này - chỉ lấy tháng 7 (18, 21, 24, 26, 29)
      dates = allDates.slice(0, 5);
      revenues = allRevenues.slice(0, 5);
    } else if (timeFilter === "quarter") {
      // Quý này - lấy tất cả (Q3: tháng 7, 8, 9)
      dates = allDates;
      revenues = allRevenues;
    } else if (timeFilter === "year") {
      // Năm nay - lấy tất cả
      dates = allDates;
      revenues = allRevenues;
    }
    // "all" - lấy tất cả
    
    return { dates, revenues };
  }, [timeFilter]);

  // Bar Chart Options
  const barChartOptions = useMemo(() => {
    const textColor = isDarkMode ? "#ffffff" : "#6b7280";
    const lineColor = isDarkMode ? "rgba(255, 255, 255, 0.2)" : "#e5e7eb";
    const gridLineColor = isDarkMode ? "rgba(255, 255, 255, 0.1)" : "rgba(229, 231, 235, 0.5)";
    const tooltipBg = isDarkMode ? "rgba(42, 42, 42, 0.95)" : "rgba(255, 255, 255, 0.95)";
    const tooltipText = isDarkMode ? "#ffffff" : "#1f2937";
    const tooltipBorder = isDarkMode ? "#a78bfa" : "#667eea";
    const tooltipHighlight = isDarkMode ? "#a78bfa" : "#667eea";

    return {
      chart: {
        type: "column",
        height: 400, // Match donut chart height
        backgroundColor: "transparent",
      },
      title: {
        text: null,
      },
      xAxis: {
        categories: revenueFluctuationData.dates,
        labels: {
          rotation: -45,
          style: {
            fontSize: "11px",
            color: textColor,
          },
        },
        lineColor: lineColor,
        tickColor: lineColor,
        gridLineColor: gridLineColor,
      },
      yAxis: {
        title: {
          text: null,
        },
        labels: {
          formatter: function() {
            return (this as any).value + "M";
          },
          style: {
            color: textColor,
            fontSize: "12px",
          },
        },
        min: 0,
        max: 340,
        tickPositions: [0, 80, 170, 250, 340], // Match với hình: 0M, 80M, 170M, 250M, 340M
        gridLineColor: gridLineColor,
        lineColor: lineColor,
      },
      legend: {
        enabled: false,
      },
      tooltip: {
        backgroundColor: tooltipBg,
        borderColor: tooltipBorder,
        borderRadius: 8,
        borderWidth: 2,
        shadow: {
          color: "rgba(0, 0, 0, 0.1)",
          offsetX: 0,
          offsetY: 2,
          opacity: 0.1,
          width: 3,
        },
        style: {
          color: tooltipText,
          fontSize: "13px",
        },
        formatter: function() {
          return `<b style="color: ${tooltipHighlight};">${(this as any).x}</b><br/>Doanh thu: <b>${(this as any).y}M ₫</b>`;
        },
      },
    plotOptions: {
      column: {
        borderRadius: 4, // Rounded tops như trong hình
        pointPadding: 0.2, // Moderate spacing
        groupPadding: 0.15,
        borderWidth: 0,
        color: {
          linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
          stops: [
            [0, "#764ba2"], // Top - darker purple
            [0.5, "#8b5cf6"], // Middle purple
            [1, "#a78bfa"], // Bottom - lighter purple
          ],
        },
        states: {
          hover: {
            color: {
              linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
              stops: [
                [0, "#6d28d9"], // Darker purple on hover
                [0.5, "#7c3aed"],
                [1, "#8b5cf6"],
              ],
            },
            brightness: 0.9,
          },
        },
      },
    },
    series: [
      {
        name: "Doanh thu",
        data: revenueFluctuationData.revenues,
      },
    ],
      credits: {
        enabled: false,
      },
    };
  }, [revenueFluctuationData, isDarkMode]);

  // Mock data - Revenue Structure (Donut Chart)
  const revenueStructureData = useMemo(() => [
    { name: "FPT 27", y: 45, color: "#ef4444" },
    { name: "Test 202320", y: 15, color: "#f97316" },
    { name: "Food Festival", y: 12, color: "#10b981" },
    { name: "Đêm Nhạc A", y: 10, color: "#06b6d4" },
    { name: "Hello FEST 2025", y: 8, color: "#3b82f6" },
    { name: "Comedy Show", y: 5, color: "#8b5cf6" },
    { name: "TerasUM", y: 3, color: "#ec4899" },
    { name: "Test", y: 2, color: "#fbbf24" },
  ], []);

  // Mock data - Top Events by Revenue
  const topEvents = useMemo(() => [
    {
      id: "ed3c7dcb-766a-4548-8420-db1a20c0565e",
      name: "FPT 37",
      status: "Hot",
      ticketsSold: 30,
      revenue: 396000000,
    },
    {
      id: "a50deefa-3132-4fda-8991-505e3de02bef",
      name: "Test 21231231",
      status: "Hot",
      ticketsSold: 0,
      revenue: 8000000,
    },
    {
      id: "G45ca65c-53a6-4b3a-8949-b75cd8f999a",
      name: "Food Festival",
      status: "Stable",
      ticketsSold: 4,
      revenue: 4000000,
    },
    {
      id: "53d8c279-a30b-4806-802e-766d2cec067",
      name: "Đêm Nhạc AI",
      status: "Stable",
      ticketsSold: 5,
      revenue: 2500000,
    },
  ], []);

  // Donut Chart Options
  const donutChartOptions = useMemo(() => {
    const textColor = isDarkMode ? "#ffffff" : "#6b7280";
    const tooltipBg = isDarkMode ? "rgba(42, 42, 42, 0.95)" : "rgba(255, 255, 255, 0.95)";
    const tooltipText = isDarkMode ? "#ffffff" : "#1f2937";
    const tooltipBorder = isDarkMode ? "#a78bfa" : "#667eea";

    return {
      chart: {
        type: "pie",
        height: 400,
        backgroundColor: "transparent",
      },
      title: {
        text: null,
      },
      tooltip: {
        backgroundColor: tooltipBg,
        borderColor: tooltipBorder,
        borderRadius: 8,
        borderWidth: 2,
        style: {
          color: tooltipText,
          fontSize: "13px",
        },
        pointFormat: "{series.name}: <b>{point.percentage:.1f}%</b><br/>Doanh thu: <b>{point.y}M ₫</b>",
      },
      plotOptions: {
        pie: {
          innerSize: "50%",
          allowPointSelect: true,
          cursor: "pointer",
          dataLabels: {
            enabled: false,
          },
          showInLegend: true,
        },
      },
      legend: {
        layout: "horizontal",
        align: "center",
        verticalAlign: "bottom",
        itemStyle: {
          fontSize: "10px",
          color: textColor,
          fontWeight: "500",
        },
        symbolHeight: 8,
        symbolWidth: 8,
        symbolRadius: 4,
        itemMarginBottom: 5,
        itemMarginTop: 5,
        itemMarginRight: 12,
        padding: 15,
        margin: 15,
        maxHeight: null, // Remove height restriction to show all items
        enabled: true,
        useHTML: false,
      },
      series: [
        {
          name: "Doanh thu",
          data: revenueStructureData,
        },
      ],
      credits: {
        enabled: false,
      },
    };
  }, [revenueStructureData, isDarkMode]);

  return (
    <div className="dashboard-page">
      {/* Dashboard Header Bar */}
      <div className="dashboard-header-bar">
        {/* LEFT SIDE: Icon + Title + Subtitle */}
        <div className="header-left">
          <div className="header-icon-wrapper">
            <IconDashboard className="header-icon" size={24} />
          </div>
          <div className="header-text">
            <h1 className="page-title">Tổng quan</h1>
            <p className="page-description">
              Xem thống kê và phân tích tổng quan về hoạt động của bạn
            </p>
          </div>
        </div>

        {/* RIGHT SIDE: Action Buttons */}
        <div className="header-actions">
          <button 
            type="button" 
            className="header-action-btn"
            title={isDarkMode ? "Chế độ sáng" : "Chế độ tối"}
            onClick={() => {
              setIsDarkMode(!isDarkMode);
              document.documentElement.setAttribute('data-theme', !isDarkMode ? 'dark' : 'light');
            }}
          >
            {isDarkMode ? (
              <IconSun className="action-icon" />
            ) : (
              <IconMoon className="action-icon" />
            )}
          </button>
        </div>
      </div>

      {/* PHẦN 1: THỐNG KÊ TỔNG QUAN */}
      <div className="stats-section">
        <h2 className="section-title">Thống kê tổng quan</h2>
        <div className="stats-grid">
          {stats.map((stat) => (
            <div
              key={stat.id}
              className="stat-card"
              style={{ "--card-color": stat.color } as React.CSSProperties}
            >
              <div className="stat-icon">{stat.icon}</div>
              <div className="stat-content">
                <h3 className="stat-title">{stat.title}</h3>
                <div className="stat-value-wrapper">
                  <span className="stat-value">{stat.value}</span>
                  {stat.currency && (
                    <span className="stat-currency">{stat.currency}</span>
                  )}
                </div>
                {stat.subtitle && (
                  <p className="stat-subtitle">{stat.subtitle}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* PHẦN 2: BIỂU ĐỒ */}
      <div className="charts-section">
        {/* Biến Động Doanh Thu */}
        <div className="chart-container chart-large">
          <div className="chart-header">
            <div>
              <h2 className="chart-title">Biến động doanh thu</h2>
              <div className="chart-subtitle">Doanh thu theo thời gian</div>
            </div>
            <select 
              className="time-filter"
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value)}
            >
              <option value="all">Tất cả thời gian</option>
              <option value="month">Tháng này</option>
              <option value="quarter">Quý này</option>
              <option value="year">Năm nay</option>
            </select>
          </div>
          <HighchartsReact 
            ref={barChartRef}
            highcharts={Highcharts} 
            options={barChartOptions} 
          />
        </div>

        {/* Cơ Cấu Doanh Thu */}
        <div className="chart-container chart-small">
          <div className="chart-header">
            <div>
              <h2 className="chart-title">Cơ cấu doanh thu</h2>
              <div className="chart-subtitle">Phân bổ doanh thu theo sự kiện</div>
            </div>
          </div>
          <HighchartsReact 
            ref={donutChartRef}
            highcharts={Highcharts} 
            options={donutChartOptions} 
          />
        </div>
      </div>

      {/* PHẦN 3: BẢNG SỰ KIỆN HÀNG ĐẦU */}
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
              {topEvents.map((event) => (
                <tr key={event.id}>
                  <td>
                    <div className="event-name-cell">
                      <span className="event-name">{event.name}</span>
                      <span className="event-id">{event.id}</span>
                    </div>
                  </td>
                  <td>
                    <span className={`status-badge ${event.status.toLowerCase()}`}>
                      {event.status}
                    </span>
                  </td>
                  <td className="tickets-sold">{event.ticketsSold}</td>
                  <td className="revenue">
                    {event.revenue.toLocaleString("vi-VN")}₫
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;

