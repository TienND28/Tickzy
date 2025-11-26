import React, { useState, useRef, useEffect } from 'react';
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
}

const ConversationView: React.FC<ConversationViewProps> = ({
  conversation,
  onSendMessage,
  onBack,
}) => {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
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
        {conversation.messages.map((message) => {
          const isAdmin = message.senderId === 'admin';
          return (
            <div
              key={message.id}
              className={`message-bubble ${isAdmin ? 'message-admin' : 'message-user'}`}
            >
              <div className="message-content">
                <p>{message.content}</p>
                <span className="message-time">{formatTime(message.timestamp)}</span>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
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

export default ConversationView;

