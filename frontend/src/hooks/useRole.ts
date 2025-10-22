import { useAppSelector } from './reduxHooks';

export type UserRole = 'admin' | 'organizer' | 'user';

export const useRole = () => {
  const user = useAppSelector(state => state.auth.user);
  const role = (user as any)?.role as UserRole | undefined;

  return {
    role,
    isAdmin: role === 'admin',
    isOrganizer: role === 'organizer',
    isUser: role === 'user',
    isLoggedIn: !!user,
    hasRole: (requiredRole: UserRole) => role === requiredRole,
  };
};
