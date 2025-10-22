export type MockUser = {
  id: string;
  email: string;
  password: string; // plain text for mock only
  name: string;
  role: 'admin' | 'organizer' | 'user';
  phone?: string;
  avatar?: string;
};

export const mockUsers: MockUser[] = [
  { 
    id: '1', 
    email: 'admin@ticketbox.com', 
    password: 'admin123', 
    name: 'Admin Ticketbox',
    role: 'admin',
    phone: '0901234567',
    avatar: 'https://ui-avatars.com/api/?name=Admin&background=667eea&color=fff'
  },
  { 
    id: '2', 
    email: 'organizer@ticketbox.com', 
    password: 'organizer123', 
    name: 'Sky Music Events',
    role: 'organizer',
    phone: '0912345678',
    avatar: 'https://ui-avatars.com/api/?name=Sky+Music&background=ec4899&color=fff'
  },
  { 
    id: '3', 
    email: 'user@ticketbox.com', 
    password: 'user123', 
    name: 'Nguyễn Văn A',
    role: 'user',
    phone: '0923456789',
    avatar: 'https://ui-avatars.com/api/?name=Nguyen+Van+A&background=10b981&color=fff'
  },
];
