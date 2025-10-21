import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../hooks/reduxHooks";
import { logout } from "../../features/auth/authSlice";
import "./header.scss";

const Header: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
    setIsMobileMenuOpen(false);
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  return (
    <header className="event-header">
      <div className="header-container">
        <Link to="/" className="logo">
          <span className="logo-icon">🎉</span>
          <span className="logo-text">EventHub</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="desktop-nav">
          <Link to="/" className="nav-link">Trang chủ</Link>
          {user ? (
            <>
              <Link to="/events" className="nav-link">Sự kiện</Link>
              <Link to="/dashboard" className="nav-link">Dashboard</Link>
              <div className="user-menu">
                <span className="user-avatar">
                  {user.name?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase()}
                </span>
                <span className="user-name">{user.name || user.email}</span>
                <button onClick={handleLogout} className="btn btn-logout">
                  Đăng xuất
                </button>
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link">Đăng nhập</Link>
              <Link to="/register" className="btn btn-register">Đăng ký</Link>
            </>
          )}
        </nav>

        {/* Mobile Menu Toggle */}
        <button 
          className={`mobile-menu-toggle ${isMobileMenuOpen ? 'active' : ''}`}
          onClick={toggleMobileMenu}
          aria-label="Toggle menu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>

      {/* Mobile Navigation */}
      <nav className={`mobile-nav ${isMobileMenuOpen ? 'active' : ''}`}>
        <Link to="/" className="mobile-nav-link" onClick={() => setIsMobileMenuOpen(false)}>
          Trang chủ
        </Link>
        {user ? (
          <>
            <Link to="/events" className="mobile-nav-link" onClick={() => setIsMobileMenuOpen(false)}>
              Sự kiện
            </Link>
            <Link to="/dashboard" className="mobile-nav-link" onClick={() => setIsMobileMenuOpen(false)}>
              Dashboard
            </Link>
            <div className="mobile-user-info">
              <span className="mobile-user-name">{user.name || user.email}</span>
            </div>
            <button onClick={handleLogout} className="mobile-nav-link logout">
              Đăng xuất
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="mobile-nav-link" onClick={() => setIsMobileMenuOpen(false)}>
              Đăng nhập
            </Link>
            <Link to="/register" className="mobile-nav-link primary" onClick={() => setIsMobileMenuOpen(false)}>
              Đăng ký
            </Link>
          </>
        )}
      </nav>
    </header>
  );
};

export default Header;
