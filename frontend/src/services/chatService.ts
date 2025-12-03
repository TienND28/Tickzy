import axiosClient from '../api/axiosClient';

export interface ChatMessage {
  _id: string;
  conversationId: string;
  sender: {
    _id: string;
    name: string;
    avatar?: string;
    email: string;
    role: 'admin' | 'organizer' | 'attendee';
  };
  text: string;
  readBy: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ChatConversation {
  _id: string;
  type: 'default' | 'support';
  members?: Array<{
    _id: string;
    name: string;
    avatar?: string;
    email: string;
    role: 'admin' | 'organizer' | 'attendee';
  }>;
  otherUser?: {
    _id: string;
    name: string;
    avatar?: string;
    email: string;
    role: 'admin' | 'organizer' | 'attendee';
  };
  lastMessage?: ChatMessage;
  unreadCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface GetMessagesResponse {
  data: ChatMessage[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const chatService = {
  // Lấy danh sách conversations (có thể filter theo role: organizer hoặc attendee)
  getConversations: async (role?: 'organizer' | 'attendee'): Promise<ChatConversation[]> => {
    try {
      const params = role ? { role } : {};
      const response = await axiosClient.get('/api/chat/conversations', { params });
      console.log('[chatService] getConversations response:', response.data);
      return response.data as ChatConversation[];
    } catch (error: any) {
      console.error('[chatService] Error fetching conversations:', error);
      throw error;
    }
  },

  // Lấy messages của 1 conversation
  getMessages: async (
    conversationId: string,
    page: number = 1,
    limit: number = 50,
    forceRefresh: boolean = false
  ): Promise<GetMessagesResponse> => {
    try {
      // Thêm timestamp để tránh cache khi reload trang
      const params: any = { page, limit };
      if (forceRefresh) {
        params._t = Date.now(); // Thêm timestamp để bypass cache
      }
      
      const response = await axiosClient.get(
        `/api/chat/conversations/${conversationId}/messages`,
        {
          params,
          // Đảm bảo không cache
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0'
          }
        }
      );
      console.log('[chatService] getMessages response:', response.data);
      return response.data as GetMessagesResponse;
    } catch (error: any) {
      console.error('[chatService] Error fetching messages:', {
        conversationId,
        status: error.response?.status,
        message: error.response?.data?.message || error.message,
      });
      throw error;
    }
  },

  // Gửi tin nhắn (lưu vào DB)
  sendMessage: async (conversationId: string, text: string): Promise<ChatMessage> => {
    try {
      const response = await axiosClient.post(
        `/api/chat/conversations/${conversationId}/messages`,
        { text }
      );
      console.log('[chatService] sendMessage response:', response.data);
      return response.data as ChatMessage;
    } catch (error: any) {
      console.error('[chatService] Error sending message:', {
        conversationId,
        status: error.response?.status,
        message: error.response?.data?.message || error.message,
      });
      throw error;
    }
  },

  // Tạo support conversation (nếu cần)
  createSupportConversation: async (): Promise<ChatConversation> => {
    try {
      const response = await axiosClient.post('/api/chat/conversations/support');
      console.log('[chatService] createSupportConversation response:', response.data);
      return response.data as ChatConversation;
    } catch (error: any) {
      console.error('[chatService] Error creating support conversation:', error);
      throw error;
    }
  },

  // Đánh dấu conversation đã đọc
  markAsRead: async (conversationId: string): Promise<void> => {
    try {
      await axiosClient.put(`/api/chat/conversations/${conversationId}/read`);
      console.log('[chatService] Marked conversation as read:', conversationId);
    } catch (error: any) {
      console.error('[chatService] Error marking conversation as read:', error);
      throw error;
    }
  },
};

