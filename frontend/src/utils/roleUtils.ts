/**
 * Utility functions for role
 * Frontend và Backend đều dùng: 'admin', 'organizer', 'attendee'
 */

export type Role = 'admin' | 'organizer' | 'attendee';

/**
 * Normalize role - giữ nguyên role từ backend (không cần convert nữa)
 * @param role - Role từ backend ('admin', 'organizer', 'attendee')
 * @returns Role cho frontend ('admin', 'organizer', 'attendee')
 */
export const normalizeRole = (role: string | undefined | null): Role => {
  if (!role) {
    return 'attendee'; // Default fallback
  }
  
  // Frontend và Backend đều dùng cùng role: 'admin', 'organizer', 'attendee'
  if (role === 'admin' || role === 'organizer' || role === 'attendee') {
    return role;
  } else if (role === 'user') {
    // Nếu có 'user' cũ từ localStorage, convert thành 'attendee'
    console.warn('⚠️ [roleUtils] Found old "user" role, converting to "attendee"');
    return 'attendee';
  } else {
    // Fallback: nếu role không hợp lệ, mặc định là 'attendee'
    console.warn('⚠️ [roleUtils] Unknown role:', role, '- defaulting to attendee');
    return 'attendee';
  }
};

/**
 * Check if role is valid
 */
export const isValidRole = (role: string): role is Role => {
  return role === 'admin' || role === 'organizer' || role === 'attendee';
};

