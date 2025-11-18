import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './AdminPageHeader.scss';

interface AdminPageHeaderProps {
  title: string;
  subtitle?: string;
  showBackButton?: boolean;
  backTo?: string;
  rightContent?: React.ReactNode;
}

const AdminPageHeader: React.FC<AdminPageHeaderProps> = ({
  title,
  subtitle,
  showBackButton = true,
  backTo = '/admin/dashboard',
  rightContent
}) => {
  const { t } = useTranslation();

  return (
    <div className="admin-page-header">
      <div className="header-left">
        {showBackButton && (
          <Link to={backTo} className="back-btn">
            <span className="back-icon">←</span>
            <span>{t('common.backToDashboard')}</span>
          </Link>
        )}
        <div className="page-title-section">
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="page-subtitle">{subtitle}</p>}
        </div>
      </div>
      {rightContent && (
        <div className="header-right">
          {rightContent}
        </div>
      )}
    </div>
  );
};

export default AdminPageHeader;
