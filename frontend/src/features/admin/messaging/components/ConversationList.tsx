import React from 'react';
import './ConversationList.scss';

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

interface ConversationListProps {
  conversations: Conversation[];
  onSelectConversation: (conversationId: string) => void;
  activeTab: 'organizer' | 'attendee';
}

const ConversationList: React.FC<ConversationListProps> = ({
  conversations,
  onSelectConversation,
  activeTab,
}) => {
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="conversation-list">
      {conversations.length === 0 ? (
        <div className="empty-list">
          <div className="empty-illustration">
            <svg viewBox="0 0 200 200" className="empty-illustration-svg">
              {/* Sky gradient */}
              <defs>
                <linearGradient id="skyGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style={{stopColor: '#ff6b35', stopOpacity: 1}} />
                  <stop offset="100%" style={{stopColor: '#ff8c42', stopOpacity: 1}} />
                </linearGradient>
                <linearGradient id="oceanGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style={{stopColor: '#ff6b35', stopOpacity: 1}} />
                  <stop offset="100%" style={{stopColor: '#c0392b', stopOpacity: 1}} />
                </linearGradient>
              </defs>
              
              {/* Sky */}
              <rect x="0" y="0" width="200" height="130" fill="url(#skyGradient)" />
              
              {/* Sun */}
              <circle cx="100" cy="130" r="40" fill="#ffd700" />
              
              {/* Ocean */}
              <rect x="0" y="130" width="200" height="70" fill="url(#oceanGradient)" />
              
              {/* Waves */}
              <path d="M 0 130 Q 50 120 100 130 T 200 130 L 200 200 L 0 200 Z" fill="#ffffff" opacity="0.3" />
              
              {/* Beach */}
              <rect x="0" y="160" width="200" height="40" fill="#f4e4bc" />
              
              {/* Character */}
              <circle cx="100" cy="145" r="12" fill="#ffd700" />
              <ellipse cx="100" cy="160" rx="15" ry="18" fill="#ffd700" />
              <ellipse cx="95" cy="155" rx="3" ry="4" fill="#ffffff" />
              <ellipse cx="105" cy="155" rx="3" ry="4" fill="#ffffff" />
              <ellipse cx="100" cy="160" rx="2" ry="3" fill="#000000" />
              <line x1="88" y1="165" x2="85" y2="175" stroke="#ffd700" strokeWidth="3" strokeLinecap="round" />
              <line x1="112" y1="165" x2="115" y2="175" stroke="#ffd700" strokeWidth="3" strokeLinecap="round" />
              <line x1="100" y1="178" x2="100" y2="190" stroke="#ffd700" strokeWidth="4" strokeLinecap="round" />
              <line x1="92" y1="190" x2="88" y2="195" stroke="#ffd700" strokeWidth="3" strokeLinecap="round" />
              <line x1="108" y1="190" x2="112" y2="195" stroke="#ffd700" strokeWidth="3" strokeLinecap="round" />
              
              {/* Shadow */}
              <ellipse cx="100" cy="195" rx="20" ry="5" fill="#000000" opacity="0.3" />
            </svg>
          </div>
          <h3>Không tìm thấy tin nhắn nào</h3>
        </div>
      ) : (
        <ul className="conversation-items">
          {conversations.map((conversation) => (
            <li
              key={conversation.id}
              className={`conversation-item ${conversation.unreadCount > 0 ? 'has-unread' : ''}`}
              onClick={() => onSelectConversation(conversation.id)}
            >
              <div className="conversation-avatar">
                {conversation.userAvatar ? (
                  <img
                    src={conversation.userAvatar}
                    alt={conversation.userName}
                  />
                ) : (
                  <div className="avatar-placeholder">
                    {getInitials(conversation.userName)}
                  </div>
                )}
              </div>
              <div className="conversation-info">
                <div className="conversation-header">
                  <span className={`conversation-name ${conversation.unreadCount > 0 ? 'unread' : ''}`}>
                    {conversation.userName}
                  </span>
                  <span className="conversation-time">{conversation.lastMessageTime}</span>
                </div>
                <div className="conversation-footer">
                  <span className={`conversation-preview ${conversation.unreadCount > 0 ? 'unread' : ''}`}>
                    {conversation.lastMessage}
                  </span>
                  {conversation.unreadCount > 0 && (
                    <span className="unread-badge">{conversation.unreadCount}</span>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ConversationList;

