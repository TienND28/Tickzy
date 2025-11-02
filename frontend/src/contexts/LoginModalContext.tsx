import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';

type ModalType = 'login' | 'register' | 'forgot-password' | null;

interface AuthModalContextType {
  currentModal: ModalType;
  openLoginModal: () => void;
  openRegisterModal: () => void;
  openForgotPasswordModal: () => void;
  closeModal: () => void;
  switchToModal: (modalType: ModalType) => void;
}

const AuthModalContext = createContext<AuthModalContextType | undefined>(undefined);

export const useAuthModal = () => {
  const context = useContext(AuthModalContext);
  if (!context) {
    throw new Error('useAuthModal must be used within an AuthModalProvider');
  }
  return context;
};

// For backward compatibility
export const useLoginModal = () => {
  const { currentModal, openLoginModal, closeModal } = useAuthModal();
  return {
    isLoginModalOpen: currentModal === 'login',
    openLoginModal,
    closeLoginModal: closeModal,
  };
};

interface AuthModalProviderProps {
  children: ReactNode;
}

export const AuthModalProvider: React.FC<AuthModalProviderProps> = ({ children }) => {
  const [currentModal, setCurrentModal] = useState<ModalType>(null);

  // Auto lock/unlock scroll when modal opens/closes
  useEffect(() => {
    if (currentModal) {
      // Lock scroll when any modal is open
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.top = `-${window.scrollY}px`;
      document.body.style.width = '100%';
      document.body.classList.add('modal-open');
      
      // Store current scroll position
      const scrollY = window.scrollY;
      document.body.dataset.scrollY = scrollY.toString();
    } else {
      // Unlock scroll when all modals are closed
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      document.body.classList.remove('modal-open');
      
      // Restore scroll position
      const scrollY = document.body.dataset.scrollY || '0';
      window.scrollTo(0, parseInt(scrollY));
      delete document.body.dataset.scrollY;
    }

    // Cleanup function to ensure scroll is unlocked on unmount
    return () => {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      document.body.classList.remove('modal-open');
    };
  }, [currentModal]);

  const openLoginModal = () => setCurrentModal('login');
  const openRegisterModal = () => setCurrentModal('register');
  const openForgotPasswordModal = () => setCurrentModal('forgot-password');
  const closeModal = () => setCurrentModal(null);
  const switchToModal = (modalType: ModalType) => setCurrentModal(modalType);

  return (
    <AuthModalContext.Provider value={{
      currentModal,
      openLoginModal,
      openRegisterModal,
      openForgotPasswordModal,
      closeModal,
      switchToModal,
    }}>
      {children}
    </AuthModalContext.Provider>
  );
};

// Keep LoginModalProvider for backward compatibility
export const LoginModalProvider = AuthModalProvider;