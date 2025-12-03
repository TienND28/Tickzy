import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAppSelector } from '../hooks/reduxHooks';
import { useRole } from '../hooks/useRole';
import Dashboardlayout from '../features/user/dashboard/shared/Dashboardlayout';
import DashboardPage from '../features/user/dashboard/UserDashboardPage';
import UserSettingsPage from '../features/user/settings/UserSettingsPage';
import MyTicketsPage from '../features/user/tickets/MyTicketsPage';
import TicketDetailPage from '../features/user/tickets/TicketDetailPage';
import SubscriptionPage from '../features/user/subscription/SubscriptionPage';
import EventReviewListPage from '../features/user/review/EventReviewListPage';
import EventReviewDetailPage from '../features/user/review/detail/EventReviewDetailPage';
import CreateEventForm from '../features/event/CreateEventForm';
import MyEventsPage from '../features/organizer/events/MyEventsPage';
import ReportsPage from '../features/organizer/reports/ReportsPage';
import TermsPage from '../features/organizer/terms/TermsPage';
import RevenueDashboard from '../features/organizer/revenue/RevenueDashboard';
import EventManagementPage from '../features/organizer/event-management/EventManagementPage';
import FeedbackPage from '../features/organizer/feedback/FeedBackPage';
// import ReviewPage from '../features/user/review/ReviewPage'; // File doesn't exist
import ContactAdminPage from '../features/user/support/ContactAdminPage';

// Component to handle dashboard index route - redirect user to settings, organizer to overview
const DashboardIndexRoute: React.FC = () => {
  const { isUser, isOrganizer } = useRole();
  
  // Nếu là User/Attendee, redirect đến trang cài đặt tài khoản
  if (isUser) {
    return <Navigate to="/dashboard/settings" replace />;
  }
  
  // Organizer hiển thị dashboard tổng quan
  if (isOrganizer) {
    return <DashboardPage />;
  }
  
  // Fallback: hiển thị dashboard tổng quan cho các role khác
  return <DashboardPage />;
};

// Component to handle review route - redirect Organizer role to dashboard
const ReviewRoute: React.FC = () => {
  const { isUser, isOrganizer } = useRole();
  
  // QUAN TRỌNG: Organizer KHÔNG có quyền truy cập "Đánh giá sự kiện"
  // Chỉ Attendee/User mới có quyền
  if (isOrganizer) {
    console.log('🚫 [ReviewRoute] Organizer role detected - redirecting to dashboard (Organizer cannot access reviews)');
    return <Navigate to="/dashboard" replace />;
  }
  
  // User/Attendee có quyền truy cập
  if (isUser) {
    console.log('✅ [ReviewRoute] User role - showing review page');
    return <EventReviewListPage />;
  }
  
  // Fallback: cho phép truy cập (có thể là Admin đang test)
  return <EventReviewListPage />;
};

// Component to handle review detail route - redirect Organizer role to dashboard
const ReviewDetailRoute: React.FC = () => {
  const { isUser, isOrganizer } = useRole();
  
  // QUAN TRỌNG: Organizer KHÔNG có quyền truy cập "Đánh giá sự kiện"
  // Chỉ Attendee/User mới có quyền
  if (isOrganizer) {
    console.log('🚫 [ReviewDetailRoute] Organizer role detected - redirecting to dashboard (Organizer cannot access reviews)');
    return <Navigate to="/dashboard" replace />;
  }
  
  // User/Attendee có quyền truy cập
  if (isUser) {
    console.log('✅ [ReviewDetailRoute] User role - showing review detail page');
    return <EventReviewDetailPage />;
  }
  
  // Fallback: cho phép truy cập (có thể là Admin đang test)
  return <EventReviewDetailPage />;
};

// Component to handle tickets route - redirect Organizer role to dashboard
const TicketsRoute: React.FC = () => {
  const { isUser, isOrganizer } = useRole();
  
  // QUAN TRỌNG: Organizer KHÔNG có quyền truy cập "Vé của tôi"
  // Chỉ Attendee/User mới có quyền (vì organizer không thể mua vé)
  if (isOrganizer) {
    console.log('🚫 [TicketsRoute] Organizer role detected - redirecting to dashboard (Organizer cannot access tickets)');
    return <Navigate to="/dashboard" replace />;
  }
  
  // User/Attendee có quyền truy cập
  if (isUser) {
    console.log('✅ [TicketsRoute] User role - showing tickets page');
    return <MyTicketsPage />;
  }
  
  // Fallback: cho phép truy cập (có thể là Admin đang test)
  return <MyTicketsPage />;
};

// Component to handle ticket detail route - redirect Organizer role to dashboard
const TicketDetailRoute: React.FC = () => {
  const { isUser, isOrganizer } = useRole();
  
  // QUAN TRỌNG: Organizer KHÔNG có quyền truy cập "Vé của tôi"
  // Chỉ Attendee/User mới có quyền (vì organizer không thể mua vé)
  if (isOrganizer) {
    console.log('🚫 [TicketDetailRoute] Organizer role detected - redirecting to dashboard (Organizer cannot access tickets)');
    return <Navigate to="/dashboard" replace />;
  }
  
  // User/Attendee có quyền truy cập
  if (isUser) {
    console.log('✅ [TicketDetailRoute] User role - showing ticket detail page');
    return <TicketDetailPage />;
  }
  
  // Fallback: cho phép truy cập (có thể là Admin đang test)
  return <TicketDetailPage />;
};

// Component to handle events route - redirect User role to dashboard
const EventsRoute: React.FC = () => {
  const { isUser, isOrganizer } = useRole();
  const user = useAppSelector(state => state.auth.user);
  const userRole = (user as any)?.role;
  // Frontend và backend đều dùng 'attendee', không cần normalize
  const normalizedRole = userRole;
  
  console.log('🔍 [EventsRoute] Role check:', { 
    isUser, 
    isOrganizer, 
    rawRole: userRole,
    normalizedRole
  });
  
  // QUAN TRỌNG: User role KHÔNG có quyền truy cập "Sự kiện của tôi"
  // Chỉ Organizer và Admin mới có quyền
  if (isUser) {
    console.log('🚫 [EventsRoute] User role detected - redirecting to dashboard (User cannot access events)');
    return <Navigate to="/dashboard" replace />;
  }
  
  // Organizer và Admin có quyền truy cập
  if (isOrganizer || normalizedRole === 'organizer') {
    console.log('✅ [EventsRoute] Organizer role - showing events page');
    return <MyEventsPage />;
  }
  
  // Fallback: nếu không phải User, cho phép truy cập (có thể là Admin)
  console.log('✅ [EventsRoute] Non-User role - showing events page');
  return <MyEventsPage />;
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
        <Route index element={<DashboardIndexRoute />} />
        <Route path="settings" element={<UserSettingsPage />} />
        {/* Tickets routes - only accessible for Attendee/User, redirect Organizer to dashboard */}
        <Route path="tickets" element={<TicketsRoute />} />
        <Route path="tickets/:id" element={<TicketDetailRoute />} />
        <Route path="subscription" element={<SubscriptionPage />} />
        <Route path="support" element={<ContactAdminPage />} />
        {/* Review routes - only accessible for Attendee/User, redirect Organizer to dashboard */}
        <Route path="review" element={<ReviewRoute />} />
        <Route path="review/:id" element={<ReviewDetailRoute />} />
        {/* Events routes - only accessible for Organizer, redirect User/Attendee to dashboard */}
        {/* Specific routes must come before the general 'events' route */}
        <Route path="events/create" element={<CreateEventForm />} />
        <Route path="events/:eventId/manage" element={<EventManagementPage />} />
        <Route path="events/:eventId/revenue" element={<RevenueDashboard />} />
        {/* General events route with role-based access control */}
        <Route path="events" element={<EventsRoute />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="terms" element={<TermsPage />} />
        <Route path="feedback" element={<FeedbackPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Dashboardlayout>
  );
};

export default DashboardRouter;