import { useAppSelector } from './reduxHooks';
import { normalizeRole, Role } from '../utils/roleUtils';

export type UserRole = 'admin' | 'organizer' | 'attendee';

export const useRole = () => {
  const user = useAppSelector(state => state.auth.user);
  
  // QUAN TRỌNG: Normalize role từ backend sang frontend
  // User trong Redux đã được normalize rồi, nhưng double check để đảm bảo
  const rawRole = (user as any)?.role;
  const role = normalizeRole(rawRole) as UserRole | undefined;

  // Debug log để kiểm tra role
  if (user) {
    console.log('🔍 [useRole] Role normalization:', {
      rawRole,
      normalizedRole: role,
      isAdmin: role === 'admin',
      isOrganizer: role === 'organizer',
      isAttendee: role === 'attendee'
    });
  }

  return {
    role: role,
    isAdmin: role === 'admin',
    isOrganizer: role === 'organizer', // CHỈ trả về true khi role === 'organizer'
    isAttendee: role === 'attendee', // CHỈ trả về true khi role === 'attendee'
    isUser: role === 'attendee', // Alias cho backward compatibility
    isLoggedIn: !!user,
    hasRole: (requiredRole: UserRole) => role === requiredRole,
  };
};
