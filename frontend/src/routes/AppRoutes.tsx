import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import ResetPasswordPage from "../features/auth/reset-password/ResetPasswordPage";
import EmailVerificationPage from "../features/auth/email-verification/EmailVerificationPage";
import HomePage from "../pages/home/HomePage";
import Layout from "../components/layout/home/layout/Layout";
import ScrollToTop from "../components/ScrollToTop";
import DashboardRouter from "./DashboardRouter";
import AdminRouter from "./AdminRouter";
import GoogleCallbackPage from "../pages/GoogleCallbackPage";
import EventDetailsPage from "../components/event/EventDetailsPage";
import EventsPage from "../components/event/EventsPage";
import Profile from "../components/layout/home/profile/Profile";
import PricingPage from "../pages/upgrade/UpgradePage";
import DiscoverPage from "../pages/discover/DiscoverPage";
import NewsPage from "../pages/news/NewsPage";
import NewsDetailPage from "../pages/news/NewsDetailPage";
import ContactPage from "../pages/contact/ContactPage";
import CreateEventPage from "../pages/createEvent/CreateEventPage";
import UpgradePage from "../pages/upgrade/UpgradePage";


const AppRoutes: React.FC = () => {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          {/* Redirect auth pages to home - use modal instead */}
          <Route path="login" element={<Navigate to="/" replace />} />
          <Route path="register" element={<Navigate to="/" replace />} />
          <Route path="forgot-password" element={<Navigate to="/" replace />} />
          {/* Keep these pages as they serve specific purposes */}
          <Route path="reset-password" element={<ResetPasswordPage />} />
          <Route path="verify-email" element={<EmailVerificationPage />} />
          <Route path="home" element={<HomePage />} />
          <Route path="events" element={<EventsPage />} />
          <Route path="event/:id" element={<EventDetailsPage />} />
          <Route path="profile" element={<Profile />} />
          <Route path="pricing" element={<PricingPage />} />
          <Route path="upgrade" element={<UpgradePage />} />
          <Route path="discover" element={<DiscoverPage />} />
          <Route path="news" element={<NewsPage />} />
          <Route path="news/:id" element={<NewsDetailPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="create-event" element={<CreateEventPage />} />
        </Route>
        <Route path="/dashboard/*" element={<DashboardRouter />} />
        <Route path="/admin/*" element={<AdminRouter />} />
        <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
        <Route path="/auth/google/pending" element={<GoogleCallbackPage />} />
        <Route path="/auth/google/error" element={<GoogleCallbackPage />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  );
};

export default AppRoutes;
