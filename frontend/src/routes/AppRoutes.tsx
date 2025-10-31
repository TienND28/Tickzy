import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "../features/auth/login/LoginPage";
import RegisterPage from "../features/auth/register/RegisterPage";
import ForgotPasswordPage from "../features/auth/forgot-password/ForgotPasswordPage";
import ResetPasswordPage from "../features/auth/reset-password/ResetPasswordPage";
import EmailVerificationPage from "../features/auth/email-verification/EmailVerificationPage";
import HomePage from "../pages/HomePage";
import Layout from "../components/layout/home/layout/Layout";
import ScrollToTop from "../components/ScrollToTop";
import DashboardRouter from "./DashboardRouter";
import AdminRouter from "./AdminRouter";
import GoogleCallbackPage from "../pages/GoogleCallbackPage";
import EventDetailsPage from "../components/event/EventDetailsPage";
import EventsPage from "../components/event/EventsPage";
import VenuesPage from "../components/Venues/VenuesPage";
import CustomEvent from "../components/event/CustomEventPage"
import DashboardPage from "../pages/DashboardPage";
import Profile from "../components/layout/home/profile/Profile";


const AppRoutes: React.FC = () => {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="reset-password" element={<ResetPasswordPage />} />
          <Route path="verify-email" element={<EmailVerificationPage />} />
          <Route path="home" element={<HomePage />} />
          <Route path="events" element={<EventsPage />} />
          <Route path="event/:id" element={<EventDetailsPage />} />
          <Route path="venues" element ={<VenuesPage />} />
          <Route path="cusevent" element={<CustomEvent />} />
          <Route path="/dashboard" element={<DashboardPage />} /> 
          <Route path="profile" element={<Profile />} />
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
