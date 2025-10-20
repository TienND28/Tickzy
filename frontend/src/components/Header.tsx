import React from 'react';
import './header.scss';

const Header: React.FC = () => {
  return (
    <header className="header">
      <div className="container">
        <div className="logo"> {/* leave blank for user input */}
          <span className="logo-text">{/* Tên hệ thống (để trống) */}</span>
        </div>
        <div className="tagline">Event Management</div>
      </div>
    </header>
  );
};

export default Header;