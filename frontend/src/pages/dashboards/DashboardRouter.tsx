import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAppSelector } from '../../hooks/reduxHooks';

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

  // Simple dashboard based on role
  return (
    <div style={{ padding: '40px', textAlign: 'center' }}>
      <h1>
        {role === 'organizer' && '🎪 Organizer Dashboard'}
        {role === 'user' && '👤 User Dashboard'}
      </h1>
      <p>Chào mừng {user.name}!</p>
      <p>Role: <strong>{role}</strong></p>
      <p style={{ marginTop: '20px', color: '#666' }}>
        Dashboard đầy đủ đang được phát triển...
      </p>
    </div>
  );
};

export default DashboardRouter;

