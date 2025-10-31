import React from "react";
import OrganizerPageHeader from "../organizerPageHeader/OrganizerPageHeader"; // ✅ thêm dòng này
import "./OrganizerLayout.scss";

interface OrganizerLayoutProps {
  children: React.ReactNode;
}

const OrganizerLayout: React.FC<OrganizerLayoutProps> = ({ children }) => {
  return (
    <div className="organizer-layout">
      {/* Header cố định trên cùng */}
      <OrganizerPageHeader title="Bảng điều khiển Organizer" /> {/* ✅ Gọi đúng props */}
      
      {/* Nội dung trang */}
      <main className="organizer-main-content">{children}</main>
    </div>
  );
};

export default OrganizerLayout;
