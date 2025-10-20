// GIỮ LẠI FILE NÀY - Dùng để test trước khi có backend
// Sau khi backend ready, chỉ cần sửa authSlice.ts
export type MockUser = {
  id: string;
  email: string;
  password: string; // plain text for mock only
  name: string;
};

export const mockUsers: MockUser[] = [
  { id: '1', email: 'user1@example.com', password: 'password1', name: 'User One' },
  { id: '2', email: 'user2@example.com', password: 'password2', name: 'User Two' },
];
