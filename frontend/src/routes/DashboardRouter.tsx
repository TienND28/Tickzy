import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAppSelector } from '../hooks/reduxHooks';
import { useRole } from '../hooks/useRole';
import Dashboardlayout from '../features/user/dashboard/Dashboardlayout';
import DashboardPage from '../pages/userDashboard/UserDashboardPage';
import UserSettingsPage from '../features/user/settings/UserSettingsPage';
import MyTicketsPage from '../features/user/tickets/MyTicketsPage';
import SubscriptionPage from '../features/user/subscription/SubscriptionPage';
import ReviewPage from '../features/user/review/ReviewPage';

// Component to handle events route - redirect User role to dashboard
const EventsRoute: React.FC = () => {
  const { isUser } = useRole();
  
  if (isUser) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return <div>Sự kiện của tôi</div>;
};

const DashboardRouter: React.FC = () => {
  const user = useAppSelector(state => state.auth.user);
  const { isAdmin } = useRole();

  // Redirect to login if not authenticated
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Redirect admin users to admin panel
  if (isAdmin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return (
    <Dashboardlayout>
      <Routes>
            <Route index element={<DashboardPage />} />
            <Route path="settings" element={<UserSettingsPage />} />
            <Route path="tickets" element={<MyTicketsPage />} />
            {/* Events route - only accessible for Organizer, redirect User to dashboard */}
            <Route path="events/*" element={<EventsRoute />} />
            <Route path="subscription" element={<SubscriptionPage />} />
            <Route path="review" element={<ReviewPage />} />
            <Route path="contact-admin" element={<div style={{ padding: '2rem' }}>Liên Lạc Với Admin</div>} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Dashboardlayout>
  );
};

export default DashboardRouter;

