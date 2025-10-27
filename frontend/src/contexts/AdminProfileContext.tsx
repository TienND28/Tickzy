import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAppSelector } from '../hooks/reduxHooks';

interface AdminProfile {
  name: string;
  email: string;
  phone: string;
  bio: string;
  avatar: string;
}

interface AdminProfileContextType {
  profile: AdminProfile;
  updateProfile: (updates: Partial<AdminProfile>) => void;
  isLoading: boolean;
}

const AdminProfileContext = createContext<AdminProfileContextType | undefined>(undefined);

interface AdminProfileProviderProps {
  children: ReactNode;
}

export const AdminProfileProvider: React.FC<AdminProfileProviderProps> = ({ children }) => {
  const user = useAppSelector((state) => state.auth.user);
  const [profile, setProfile] = useState<AdminProfile>({
    name: user?.name || user?.fullName || 'Admin Ticketbox',
    email: user?.email || 'admin@ticketbox.com',
    phone: '+84 123 456 789',
    bio: 'Quản trị viên hệ thống với nhiều năm kinh nghiệm trong việc quản lý sự kiện và người dùng.',
    avatar: user?.avatar || user?.picture || ''
  });
  const [isLoading, setIsLoading] = useState(false);

  // Load profile from localStorage on mount
  useEffect(() => {
    const savedProfile = localStorage.getItem('admin-profile');
    if (savedProfile) {
      try {
        const parsedProfile = JSON.parse(savedProfile);
        setProfile(prev => ({ ...prev, ...parsedProfile }));
      } catch (error) {
        console.error('Error loading admin profile:', error);
      }
    }
  }, []);

  // Save profile to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('admin-profile', JSON.stringify(profile));
  }, [profile]);

  const updateProfile = async (updates: Partial<AdminProfile>) => {
    setIsLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setProfile(prev => ({ ...prev, ...updates }));
      
      // Show success notification
      const event = new CustomEvent('admin-profile-updated', { 
        detail: { ...profile, ...updates } 
      });
      window.dispatchEvent(event);
      
    } catch (error) {
      console.error('Error updating admin profile:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const value: AdminProfileContextType = {
    profile,
    updateProfile,
    isLoading
  };

  return (
    <AdminProfileContext.Provider value={value}>
      {children}
    </AdminProfileContext.Provider>
  );
};

export const useAdminProfile = (): AdminProfileContextType => {
  const context = useContext(AdminProfileContext);
  if (context === undefined) {
    throw new Error('useAdminProfile must be used within an AdminProfileProvider');
  }
  return context;
};
