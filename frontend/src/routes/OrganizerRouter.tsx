import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import OrganizerDashboard from '../features/organizer/dashboard/OrganizerDashboard';
import OrganizerLayout from '../components/layout/organizer/layout/OrganizerLayout';

const OrganizerRouter: React.FC = () => {
  return (
    <OrganizerLayout>
      <Routes>
        {/* Dashboard mặc định */}
        <Route index element={<OrganizerDashboard />} />
        <Route path="dashboard" element={<OrganizerDashboard />} />

        {/* Nếu nhập sai đường dẫn → quay về dashboard */}
        <Route path="*" element={<Navigate to="/organizer/dashboard" replace />} />
      </Routes>
    </OrganizerLayout>
  );
};

export default OrganizerRouter;