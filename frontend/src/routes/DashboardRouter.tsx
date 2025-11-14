import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAppSelector } from '../hooks/reduxHooks';
import Dashboardlayout from '../features/user/dashboard/Dashboardlayout';
import DashboardPage from '../pages/userDashboard/UserDashboardPage';
import UserSettingsPage from '../features/user/settings/UserSettingsPage';
import MyTicketsPage from '../features/user/tickets/MyTicketsPage';
import SubscriptionPage from '../features/user/subscription/SubscriptionPage';
import CreateEventForm from '../features/event/CreateEventForm';
import MyEventsPage from '../features/organizer/events/MyEventsPage';
import ReportsPage from '../features/organizer/reports/ReportsPage';
import TermsPage from '../features/organizer/terms/TermsPage';
import RevenueDashboard from '../features/organizer/revenue/RevenueDashboard';
import EventManagementPage from '../features/organizer/event-management/EventManagementPage';
import ReviewPage from '../features/user/review/ReviewPage';

const DashboardRouter: React.FC = () => {
  const user = useAppSelector(state => state.auth.user);
  const role = (user as any)?.role;

  // Redirect to login if not authenticated
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Redirect admin users to admin panel
  if (role === 'admin') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return (
    <Dashboardlayout>
      <Routes>
        <Route index element={<DashboardPage />} />
        <Route path="settings" element={<UserSettingsPage />} />
        <Route path="tickets" element={<MyTicketsPage />} />
        <Route path="subscription" element={<SubscriptionPage />} />
        <Route path="review" element={<ReviewPage />} />
        <Route path="contact-admin" element={<div style={{ padding: '2rem' }}>Liên Lạc Với Admin</div>} />
        <Route path="events/create" element={<CreateEventForm />} />
        <Route path="events" element={<MyEventsPage />} />
        <Route path="events/:eventId/manage" element={<EventManagementPage />} />
        <Route path="events/:eventId/revenue" element={<RevenueDashboard />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="terms" element={<TermsPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Dashboardlayout>
  );
};

export default DashboardRouter;
