import { useAppSelector } from './reduxHooks';

export type UserRole = 'admin' | 'organizer' | 'user';

export const useRole = () => {
  const user = useAppSelector(state => state.auth.user);
  // Backend có thể trả về 'attendee', frontend dùng 'user'
  // Normalize role: 'attendee' -> 'user'
  const rawRole = (user as any)?.role as UserRole | 'attendee' | undefined;
  let role: UserRole | undefined;
  
  if (rawRole === 'attendee') {
    role = 'user';
  } else if (rawRole === 'admin' || rawRole === 'organizer' || rawRole === 'user') {
    role = rawRole;
  } else {
    role = undefined;
  }

  return {
    role: role,
    isAdmin: role === 'admin',
    isOrganizer: role === 'organizer',
    isUser: role === 'user', // Đã normalize 'attendee' thành 'user' ở trên
    isLoggedIn: !!user,
    hasRole: (requiredRole: UserRole) => role === requiredRole,
  };
};
