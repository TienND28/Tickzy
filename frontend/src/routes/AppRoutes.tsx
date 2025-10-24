import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "../features/auth/login/LoginPage";
import RegisterPage from "../features/auth/register/RegisterPage";
import HomePage from "../pages/HomePage";
import Layout from "../components/layout/Layout";
import ScrollToTop from "../components/ScrollToTop";
import DashboardRouter from "../pages/dashboards/DashboardRouter";
import AdminRouter from "../pages/admin/AdminRouter";
import GoogleCallbackPage from "../pages/GoogleCallbackPage";

const AppRoutes: React.FC = () => {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="home" element={<HomePage />} />
        </Route>
        <Route path="/dashboard/*" element={<DashboardRouter />} />
        <Route path="/admin/*" element={<AdminRouter />} />
        <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
};

export default AppRoutes;
