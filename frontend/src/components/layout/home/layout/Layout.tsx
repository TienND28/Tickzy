import React, { useEffect } from "react";
import Header from '../header/Header';
import Footer from '../footer/Footer';
import { Outlet, useLocation } from "react-router-dom";
import "./Layout.scss";



const Layout: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="layout">
      <Header />
      <main className="content">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default Layout;
