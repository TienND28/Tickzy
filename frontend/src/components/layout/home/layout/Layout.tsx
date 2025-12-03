import React, { useEffect } from "react";
import Header from '../header/Header';
import Footer from '../footer/Footer';
import { Outlet, useLocation } from "react-router-dom";
import { useRole } from "../../../../hooks/useRole";
import AdminChat from "../../../common/adminChat/AdminChat";
import "./Layout.scss";


const Layout: React.FC = () => {
  const location = useLocation();
  const { isLoggedIn, isOrganizer, isAttendee } = useRole();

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
      {isLoggedIn && (isOrganizer || isAttendee) && (
        <AdminChat mode="widget" />
      )}
    </div>
  );
};

export default Layout;
