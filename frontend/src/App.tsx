import React from "react";
import AppRoutes from "./routes/AppRoutes";
import { AuthModalProvider, useAuthModal } from "./contexts/LoginModalContext";
import LoginPage from "./features/auth/login/LoginPage";
import RegisterPage from "./features/auth/register/RegisterPage";
import ForgotPasswordPage from "./features/auth/forgot-password/ForgotPasswordPage";
import "./i18n/i18n";
import Header from "./components/layout/home/header/Header";

const AppContent: React.FC = () => {
  const { currentModal, closeModal, switchToModal } = useAuthModal();

  return (
    <>
      <Header /> 
      <AppRoutes />
      {/* Render modal versions of auth pages */}
      {currentModal === 'login' && (
        <LoginPage
          onSuccess={closeModal}
          onSwitchToRegister={() => switchToModal('register')}
          onSwitchToForgotPassword={() => switchToModal('forgot-password')}
        />
      )}

      {currentModal === 'register' && (
        <RegisterPage
          onSuccess={closeModal}
          onSwitchToLogin={() => switchToModal('login')}
        />
      )}

      {currentModal === 'forgot-password' && (
        <ForgotPasswordPage
          onSuccess={closeModal}
          onSwitchToLogin={() => switchToModal('login')}
          onSwitchToRegister={() => switchToModal('register')}
        />
      )}
    </>
  );
};

const App: React.FC = () => {
  return (
    <AuthModalProvider>
      <AppContent />
    </AuthModalProvider>
  );
};

export default App;
