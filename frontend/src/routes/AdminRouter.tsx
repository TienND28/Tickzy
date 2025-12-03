import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AdminLayout from '../components/layout/admin/layout/AdminLayout';
import AdminDashboard from '../features/admin/dashboard/AdminDashboard';
import UserManagement from '../features/admin/userManagement/UserManagement';
import EventManagement from '../features/admin/eventManagement/EventManagement';
import EventTypeManagement from '../features/admin/eventTypeManagement/EventTypeManagement';
import VenueManagement from '../features/admin/venueManagement/VenueManagement';
import NotificationManagement from '../features/admin/notificate/NotificationManagement';
import AdminSettings from '../features/admin/setting/AdminSettings';
import ActivityLogManager from '../components/admin/ActivityLogManager';
import MessagesPage from '../features/admin/messaging/MessagesPage';
import AdminFeedback from '../features/admin/feedback/AdminFeedback';
import AdminFeedbackEventDetail from '../features/admin/feedback/AdminFeedbackEventDetail';
import AdminFeedbackOverview from '../features/admin/feedback/AdminFeedbackOverview';
import RevenueManagement from '../features/admin/revenueManagement/RevenueManagement';

const AdminRouter: React.FC = () => {
  return (
    <AdminLayout>
      <Routes>
        <Route index element={<AdminDashboard />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="users" element={<UserManagement />} />
        <Route path="events" element={<EventManagement />} />
        <Route path="event-types" element={<EventTypeManagement />} />
        <Route path="venues" element={<VenueManagement />} />
        <Route path="notifications" element={<NotificationManagement />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="feedback" element={<AdminFeedbackOverview />} />
        <Route path="feedback/reviews" element={<AdminFeedback />} />
        <Route path="feedback/:eventId" element={<AdminFeedbackEventDetail />} />
        <Route path="revenue" element={<RevenueManagement />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="activity-logs" element={<ActivityLogManager />} />
        <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
      </Routes>
    </AdminLayout>
  );
};

export default AdminRouter;
