import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../hooks/reduxHooks";
import { logout } from "../../features/auth/authSlice";
import "./header.scss";

const Header: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const role = (user as any)?.role as
    | "admin"
    | "organizer"
    | "user"
    | undefined;
  const isAdmin = role === "admin";
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const eventCategories = [
    { id: "all", name: "Tất cả", icon: "🎯" },
    { id: "conference", name: "Hội nghị", icon: "🎤" },
    { id: "workshop", name: "Workshop", icon: "🛠️" },
    { id: "music", name: "Âm nhạc", icon: "🎵" },
    { id: "sports", name: "Thể thao", icon: "⚽" },
    { id: "art", name: "Nghệ thuật", icon: "🎨" },
    { id: "tech", name: "Công nghệ", icon: "💻" },
  ];

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = () => {
    dispatch(logout());
    navigate("/");
    setIsMobileMenuOpen(false);
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const handleAvatarClick = () => {
    navigate("/dashboard");
  };

  const getRoleBadge = () => {
    switch (role) {
      case "admin":
        return { icon: "👑", label: "Admin" };
      case "organizer":
        return { icon: "🎪", label: "Organizer" };
      case "user":
        return { icon: "👤", label: "Member" };
      default:
        return { icon: "👤", label: "Member" };
    }
  };

  return (
    <header className={`event-header ${isScrolled ? "scrolled" : ""}`}>
      <div className="header-container">
        <Link to="/" className="logo">
          <div className="logo-wrapper">
            <span className="logo-icon">🎉</span>
            <div className="logo-text-container">
              <span className="logo-text">EventHub Manage Better</span>
            </div>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="desktop-nav">
          {/* Hide homepage for admin */}
          {!isAdmin && (
            <Link
              to="/"
              className={`nav-link ${
                location.pathname === "/" ? "active" : ""
              }`}
            >
              <span className="nav-icon">🏠</span>
              <span>Trang chủ</span>
            </Link>
          )}

          {/* Event Dropdown */}
          <div className="nav-dropdown">
            <span className="nav-link dropdown-trigger">
              <span className="nav-icon">🎪</span>
              <span>Sự kiện</span>
              <span className="dropdown-arrow">▼</span>
            </span>
            <div className="dropdown-menu">
              {eventCategories.map((category) => (
                <div
                  key={category.id}
                  className="dropdown-item"
                  onClick={() => navigate(`/events?category=${category.id}`)}
                >
                  <span className="dropdown-icon">{category.icon}</span>
                  <span>{category.name}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Search Bar */}
          <div className="search-container">
            <input
              type="text"
              placeholder="Tìm kiếm sự kiện..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === "Enter" && searchQuery.trim()) {
                  navigate(`/events?search=${encodeURIComponent(searchQuery)}`);
                }
              }}
              className="search-input"
            />
            <button
              className="search-button"
              onClick={() => {
                if (searchQuery.trim()) {
                  navigate(`/events?search=${encodeURIComponent(searchQuery)}`);
                }
              }}
            >
              🔍
            </button>
          </div>

          {user ? (
            <>
              <div className="user-menu">
                <div
                  className="user-info"
                  onClick={handleAvatarClick}
                  style={{ cursor: "pointer" }}
                >
                  <span className="user-avatar">
                    {user.avatar || user.picture ? (
                      <img
                        src={user.avatar || user.picture}
                        alt={user.name || user.name || user.email}
                        className="avatar-image"
                        onError={(e) => {
                          // Fallback to text avatar if image fails
                          const img = e.currentTarget;
                          const fallback =
                            img.nextElementSibling as HTMLElement;
                          img.style.display = "none";
                          if (fallback) fallback.style.display = "flex";
                        }}
                      />
                    ) : null}
                    <span
                      className="avatar-inner"
                      style={{
                        display: user.avatar || user.picture ? "none" : "flex",
                      }}
                    >
                      {(user.name || user.name || user.email)
                        ?.charAt(0)
                        .toUpperCase()}
                    </span>
                    <span className="status-dot"></span>
                  </span>
                  <div className="user-details">
                    <span className="user-name">
                      {user.name || user.name || user.email}
                    </span>
                    <span className="user-role">
                      {getRoleBadge().icon} {getRoleBadge().label}
                    </span>
                  </div>
                </div>
                <button onClick={handleLogout} className="btn btn-logout">
                  <span className="btn-icon">🚪</span>
                  <span>Đăng xuất</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={`nav-link ${
                  location.pathname === "/login" ? "active" : ""
                }`}
              >
                <span className="nav-icon">🔐</span>
                <span>Đăng nhập</span>
              </Link>
              <Link to="/register" className="btn btn-register">
                <span className="btn-glow"></span>
                <span className="btn-content">
                  <span className="btn-icon">✨</span>
                  <span>Đăng ký ngay</span>
                </span>
              </Link>
            </>
          )}
        </nav>

        {/* Mobile Menu Toggle */}
        <button
          className={`mobile-menu-toggle ${isMobileMenuOpen ? "active" : ""}`}
          onClick={toggleMobileMenu}
          aria-label="Toggle menu"
        >
          <span className="hamburger-box">
            <span className="hamburger-inner"></span>
          </span>
        </button>
      </div>

      {/* Mobile Navigation */}
      <nav className={`mobile-nav ${isMobileMenuOpen ? "active" : ""}`}>
        <div className="mobile-nav-content">
          <Link
            to="/"
            className={`mobile-nav-link ${
              location.pathname === "/" ? "active" : ""
            }`}
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <span className="mobile-icon">🏠</span>
            <span>Trang chủ</span>
          </Link>
          {user ? (
            <>
              <Link
                to="/events"
                className={`mobile-nav-link ${
                  location.pathname === "/events" ? "active" : ""
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <span className="mobile-icon">🎪</span>
                <span>Sự kiện</span>
              </Link>
              <Link
                to="/dashboard"
                className={`mobile-nav-link ${
                  location.pathname === "/dashboard" ? "active" : ""
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <span className="mobile-icon">📊</span>
                <span>Dashboard</span>
              </Link>
              <div className="mobile-user-info">
                <span className="mobile-user-avatar">
                  {user.avatar || user.picture ? (
                    <img
                      src={user.avatar || user.picture}
                      alt={user.name || user.name || user.email}
                      className="mobile-avatar-image"
                      onError={(e) => {
                        const img = e.currentTarget;
                        const fallback = img.nextElementSibling as HTMLElement;
                        img.style.display = "none";
                        if (fallback) fallback.style.display = "flex";
                      }}
                    />
                  ) : null}
                  <span
                    className="mobile-avatar-inner"
                    style={{
                      display: user.avatar || user.picture ? "none" : "flex",
                    }}
                  >
                    {(user.name || user.name || user.email)
                      ?.charAt(0)
                      .toUpperCase()}
                  </span>
                </span>
                <div>
                  <span className="mobile-user-name">
                    {user.name || user.name || user.email}
                  </span>
                  <span className="mobile-user-role">
                    {getRoleBadge().label}
                  </span>
                </div>
              </div>
              <button onClick={handleLogout} className="mobile-nav-link logout">
                <span className="mobile-icon">🚪</span>
                <span>Đăng xuất</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="mobile-nav-link"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <span className="mobile-icon">🔐</span>
                <span>Đăng nhập</span>
              </Link>
              <Link
                to="/register"
                className="mobile-nav-link primary"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <span className="mobile-icon">✨</span>
                <span>Đăng ký ngay</span>
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Header;
