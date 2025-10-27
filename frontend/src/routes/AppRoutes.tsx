import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "../features/auth/login/LoginPage";
import RegisterPage from "../features/auth/register/RegisterPage";
import HomePage from "../pages/HomePage";
import Layout from "../components/layout/Layout";
import ScrollToTop from "../components/ScrollToTop";
import DashboardRouter from "../pages/dashboards/DashboardRouter";
import GoogleCallbackPage from "../pages/GoogleCallbackPage";
import EventDetailsPage from "../features/event/EventDetailsPage";
import EventsPage from "../features/event/EventsPage";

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
          <Route path="events" element={<EventsPage />} />
          <Route path="event/:id" element={<EventDetailsPage />} />
        </Route>
        <Route path="/dashboard/*" element={<DashboardRouter />} />
        <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
};

export default AppRoutes;
