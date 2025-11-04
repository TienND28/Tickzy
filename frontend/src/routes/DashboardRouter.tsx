import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAppSelector } from '../hooks/reduxHooks';
import Dashboardlayout from '../features/organizer/dashboard/Dashboardlayout';
import DashboardPage from '../pages/userDashboard/UserDashboardPage';
import UserSettingsPage from '../features/organizer/settings/UserSettingsPage';
import MyTicketsPage from '../features/organizer/tickets/MyTicketsPage';
import SubscriptionPage from '../features/organizer/subscription/SubscriptionPage';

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
            <Route path="events" element={<div>Sự kiện của tôi</div>} />
            <Route path="subscription" element={<SubscriptionPage />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Dashboardlayout>
  );
};

export default DashboardRouter;

