import React from 'react';
import { useAppDispatch, useAppSelector } from '../hooks/reduxHooks';
import { logout } from '../features/auth/authSlice';
import { useNavigate } from 'react-router-dom';

const HomePage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <div style={{ padding: 20 }}>
      <h1>Xin chào, {user?.email}</h1>
      <p>Đây là trang chính (Private)</p>
      <button onClick={handleLogout}>Đăng xuất</button>
    </div>
  );
};

export default HomePage;
