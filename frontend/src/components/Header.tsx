import React from "react";
import "./header.scss";

const Header: React.FC = () => {
  return (
    <header className="event-header">
      <div className="logo">EventHub 🎉</div>
      <nav>
        <a href="/">Trang chủ</a>
        <a href="/login">Đăng nhập</a>
        <a href="/register">Đăng ký</a>
      </nav>
    </header>
  );
};

export default Header;
