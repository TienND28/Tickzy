import React, { useState } from 'react';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import ConversationList from './components/ConversationList';
import ConversationView from './components/ConversationView';
import './MessagesPage.scss';

// Mock data types
interface Message {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: string;
  isRead: boolean;
}

interface Conversation {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  userType: 'organizer' | 'attendee';
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  messages: Message[];
}

// Mock data
const mockConversations: Conversation[] = [
  {
    id: '1',
    userId: 'user1',
    userName: 'Nguyễn Văn A',
    userAvatar: undefined,
    userType: 'organizer',
    lastMessage: 'Cảm ơn bạn đã hỗ trợ!',
    lastMessageTime: '2 giờ trước',
    unreadCount: 3,
    messages: [
      {
        id: 'm1',
        senderId: 'user1',
        senderName: 'Nguyễn Văn A',
        content: 'Xin chào, tôi cần hỗ trợ về sự kiện của tôi',
        timestamp: '2024-01-15T10:00:00',
        isRead: true,
      },
      {
        id: 'm2',
        senderId: 'admin',
        senderName: 'Admin',
        content: 'Chào bạn, tôi có thể giúp gì cho bạn?',
        timestamp: '2024-01-15T10:05:00',
        isRead: true,
      },
      {
        id: 'm3',
        senderId: 'user1',
        senderName: 'Nguyễn Văn A',
        content: 'Cảm ơn bạn đã hỗ trợ!',
        timestamp: '2024-01-15T12:00:00',
        isRead: false,
      },
    ],
  },
  {
    id: '2',
    userId: 'user2',
    userName: 'Trần Thị B',
    userAvatar: undefined,
    userType: 'organizer',
    lastMessage: 'Tôi muốn tạo sự kiện mới',
    lastMessageTime: '5 giờ trước',
    unreadCount: 0,
    messages: [
      {
        id: 'm4',
        senderId: 'user2',
        senderName: 'Trần Thị B',
        content: 'Tôi muốn tạo sự kiện mới',
        timestamp: '2024-01-15T08:00:00',
        isRead: true,
      },
    ],
  },
  {
    id: '3',
    userId: 'user3',
    userName: 'Lê Văn C',
    userAvatar: undefined,
    userType: 'attendee',
    lastMessage: 'Khi nào sự kiện bắt đầu?',
    lastMessageTime: '1 ngày trước',
    unreadCount: 1,
    messages: [
      {
        id: 'm5',
        senderId: 'user3',
        senderName: 'Lê Văn C',
        content: 'Khi nào sự kiện bắt đầu?',
        timestamp: '2024-01-14T15:00:00',
        isRead: false,
      },
    ],
  },
];

const MessagesPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'organizer' | 'attendee'>('organizer');
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);

  // Filter conversations by active tab
  const filteredConversations = mockConversations.filter(
    (conv) => conv.userType === activeTab
  );

  // Get selected conversation
  const selectedConversation = mockConversations.find(
    (conv) => conv.id === selectedConversationId
  );

  const handleSelectConversation = (conversationId: string) => {
    setSelectedConversationId(conversationId);
  };

  const handleSendMessage = (content: string) => {
    // Mock: Add new message to selected conversation
    if (selectedConversation) {
      const newMessage: Message = {
        id: `m${Date.now()}`,
        senderId: 'admin',
        senderName: 'Admin',
        content,
        timestamp: new Date().toISOString(),
        isRead: true,
      };
      // In real app, this would update via API
      console.log('Sending message:', newMessage);
    }
  };

  return (
    <div className="messages-page">
      <AdminPageHeader
        title="Tin nhắn"
        showBackButton={false}
      />

      <div className="messages-container">
        {/* Tabs */}
        <div className="messages-tabs">
          <button
            className={`tab-button ${activeTab === 'organizer' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('organizer');
              setSelectedConversationId(null);
            }}
          >
            Ban Tổ Chức
          </button>
          <button
            className={`tab-button ${activeTab === 'attendee' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('attendee');
              setSelectedConversationId(null);
            }}
          >
            Người Tham Dự
          </button>
        </div>

        {/* Main Content */}
        <div className="messages-content">
          {/* Conversation List */}
          <div className={`conversation-list-container ${selectedConversationId ? 'hidden' : ''}`}>
            <ConversationList
              conversations={filteredConversations}
              onSelectConversation={handleSelectConversation}
              activeTab={activeTab}
            />
          </div>

          {/* Conversation View */}
          {selectedConversationId && selectedConversation && (
            <div className="conversation-view-container">
              <ConversationView
                conversation={selectedConversation}
                onSendMessage={handleSendMessage}
                onBack={() => setSelectedConversationId(null)}
              />
            </div>
          )}

          {/* Empty State */}
          {!selectedConversationId && filteredConversations.length === 0 && (
            <div className="empty-state">
              <p>Chưa có cuộc trò chuyện nào với {activeTab === 'organizer' ? 'Ban Tổ Chức' : 'Người Tham Dự'}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessagesPage;

