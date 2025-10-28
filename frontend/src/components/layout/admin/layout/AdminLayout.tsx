import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAppSelector, useAppDispatch } from '../../../../hooks/reduxHooks';
import { logout } from '../../../../features/auth/authSlice';
import AdminSidebar from '../sidebar/AdminSidebar';
import AdminHeader from '../header/AdminHeader';
import { AdminProfileProvider } from '../../../../contexts/AdminProfileContext';
import './AdminLayout.scss';
import '../../../../styles/selective-dark-mode.scss';
import i18n from '../../../../i18n/i18n';

interface AdminLayoutProps {
  children?: React.ReactNode;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [language, setLanguage] = useState('vi');

  // Check if user is admin
  const role = (user as any)?.role;
  const isAdmin = role === 'admin';

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    
    if (!isAdmin) {
      navigate('/dashboard');
      return;
    }
  }, [user, isAdmin, navigate]);

  useEffect(() => {
    // Load theme preference from localStorage
    const savedTheme = localStorage.getItem('admin-theme');
    if (savedTheme) {
      setDarkMode(savedTheme === 'dark');
    }

    // Load language preference from localStorage
    const savedLanguage = localStorage.getItem('admin-lang');
    if (savedLanguage) {
      setLanguage(savedLanguage);
      try {
        i18n.changeLanguage(savedLanguage);
      } catch (e) {
        // no-op
      }
    }
  }, []);

  useEffect(() => {
    // Apply theme to document
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    document.body.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    document.body.className = darkMode ? 'dark-theme' : 'light-theme';
    localStorage.setItem('admin-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
  };

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
  };

  const changeLanguage = (lang: string) => {
    setLanguage(lang);
    try {
      i18n.changeLanguage(lang);
      localStorage.setItem('admin-lang', lang);
    } catch (e) {
      // no-op
    }
  };

  if (!user || !isAdmin) {
    return null;
  }

  return (
    <AdminProfileProvider>
      <div className={`admin-layout ${darkMode ? 'dark-theme' : 'light-theme'}`} key={language}>
        <AdminSidebar 
          collapsed={sidebarCollapsed}
          onToggle={toggleSidebar}
          currentPath={location.pathname}
        />
        <div className={`admin-main ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
          <AdminHeader
            user={user}
            onLogout={handleLogout}
            darkMode={darkMode}
            onToggleDarkMode={toggleDarkMode}
            language={language}
            onLanguageChange={changeLanguage}
          />
          <main className="admin-content">
            {children || <Outlet />}
          </main>
        </div>
      </div>
    </AdminProfileProvider>
  );
};

export default AdminLayout;
