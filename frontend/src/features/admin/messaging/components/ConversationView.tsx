import React, { useState, useRef, useEffect, memo } from 'react';
import { Send, Paperclip, Smile } from 'lucide-react';
import './ConversationView.scss';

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

interface ConversationViewProps {
  conversation: Conversation;
  onSendMessage: (content: string) => void;
  onBack: () => void;
  currentUserId?: string;
}

const ConversationView: React.FC<ConversationViewProps> = ({
  conversation,
  onSendMessage,
  onBack,
  currentUserId,
}) => {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    // Scroll đến tin nhắn mới nhất (dưới cùng)
    // Dùng requestAnimationFrame để đảm bảo DOM đã render xong
    requestAnimationFrame(() => {
      setTimeout(() => {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ 
            behavior: 'smooth',
            block: 'end',
            inline: 'nearest'
          });
        }
      }, 50); // Giảm delay xuống 50ms để nhanh hơn
    });
  };

  useEffect(() => {
    // Auto scroll xuống dưới khi có tin nhắn mới
    scrollToBottom();
  }, [conversation.messages]);

  const handleSend = () => {
    if (inputText.trim()) {
      onSendMessage(inputText.trim());
      setInputText('');
      if (inputRef.current) {
        inputRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
    // Auto-resize textarea
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor(diff / (1000 * 60));

    if (hours < 1) {
      return `${minutes} phút trước`;
    } else if (hours < 24) {
      return `${hours} giờ trước`;
    } else {
      return date.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="conversation-view">
      {/* Header */}
      <div className="conversation-header">
        <button className="back-button" onClick={onBack}>
          ←
        </button>
        <div className="header-avatar">
          {conversation.userAvatar ? (
            <img src={conversation.userAvatar} alt={conversation.userName} />
          ) : (
            <div className="avatar-placeholder">
              {getInitials(conversation.userName)}
            </div>
          )}
        </div>
        <div className="header-info">
          <h3 className="header-name">{conversation.userName}</h3>
          <span className="header-type">
            {conversation.userType === 'organizer' ? 'Ban Tổ Chức' : 'Người Tham Dự'}
          </span>
        </div>
      </div>

      {/* Messages */}
      <div className="messages-container">
        {conversation.messages.length === 0 ? (
          <div className="empty-messages">
            <p>Chưa có tin nhắn nào. Hãy bắt đầu cuộc trò chuyện!</p>
          </div>
        ) : (
          <>
            {conversation.messages
              // Sắp xếp messages theo timestamp (cũ nhất ở trên, mới nhất ở dưới)
              .slice()
              .sort((a, b) => {
                const timeA = new Date(a.timestamp).getTime();
                const timeB = new Date(b.timestamp).getTime();
                return timeA - timeB;
              })
              .filter((message, index, self) => {
                // Loại bỏ duplicate dựa trên message.id - tìm index đầu tiên của message có cùng ID
                const firstIndexById = self.findIndex((m) => m.id === message.id);
                
                // Nếu không phải message đầu tiên với ID này, bỏ qua
                if (index !== firstIndexById) {
                  return false;
                }
                
                // Kiểm tra duplicate theo content + sender + timestamp (trong vòng 1 giây)
                // Tìm message đầu tiên có cùng content, sender và timestamp gần
                const firstIndexByContent = self.findIndex((m) => {
                  const sameContent = m.content === message.content;
                  const sameSender = m.senderId === message.senderId;
                  const timeDiff = Math.abs(
                    new Date(m.timestamp).getTime() - new Date(message.timestamp).getTime()
                  );
                  return sameContent && sameSender && timeDiff < 1000;
                });
                
                // Chỉ giữ lại message đầu tiên (theo content + sender + timestamp)
                return index === firstIndexByContent;
              })
              .map((message, index, filteredMessages) => {
                // Nếu senderId === currentUserId thì là admin message (vì đây là trang admin)
                // So sánh string để đảm bảo đúng
                const isAdmin = currentUserId ? (
                  message.senderId === currentUserId ||
                  message.senderId.toString() === currentUserId.toString() ||
                  message.senderId === String(currentUserId)
                ) : false;
                
                return (
                  <MessageBubble
                    key={`${message.id}-${index}`}
                    message={message}
                    isAdmin={isAdmin}
                    formatTime={formatTime}
                  />
                );
              })}
            {/* Marker để scroll đến đây (dưới cùng) */}
            <div ref={messagesEndRef} style={{ height: '1px' }} />
          </>
        )}
      </div>

      {/* Input Box */}
      <div className="message-input-container">
        <div className="message-input-wrapper">
          <button className="input-icon-button" aria-label="Attach file">
            <Paperclip size={18} />
          </button>
          <button className="input-icon-button" aria-label="Add emoji">
            <Smile size={18} />
          </button>
          <button className="input-icon-button gif-button" aria-label="Add GIF">
            GIF
          </button>
          <textarea
            ref={inputRef}
            className="message-input"
            placeholder="Message..."
            value={inputText}
            onChange={handleInputChange}
            onKeyPress={handleKeyPress}
            rows={1}
          />
          <button
            className="send-button"
            onClick={handleSend}
            disabled={!inputText.trim()}
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

// Message Bubble Component với React.memo để tối ưu performance
const MessageBubble = memo<{
  message: Message;
  isAdmin: boolean;
  formatTime: (timestamp: string) => string;
}>(({ message, isAdmin, formatTime }) => {
  return (
    <div
      className={`message-bubble ${isAdmin ? 'message-admin' : 'message-user'}`}
    >
      <div className="message-content">
        <p>{message.content}</p>
        <span className="message-time">{formatTime(message.timestamp)}</span>
      </div>
    </div>
  );
});

MessageBubble.displayName = 'MessageBubble';

export default ConversationView;

