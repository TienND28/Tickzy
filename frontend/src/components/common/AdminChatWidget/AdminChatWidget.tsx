import React, { useState, useRef, useEffect } from "react";
import {
  X,
  Paperclip,
  Smile,
  Send,
  Search,
  MessageCircle,
  ChevronDown,
} from "lucide-react";
import "./AdminChatWidget.scss";

interface Message {
  id: string;
  text: string;
  sender: "user" | "admin";
  timestamp: Date;
  imageUrl?: string;
}

const AdminChatWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      text: "Hey! 👋\n\nFor the quickest support, Please ask your full question here. ✨\n\nYou'll be answered instantly by Tickzy, your virtual customer support sidekick, here to lend a hand.\n\n*If you'd rather chat with a real human, just say the word. As we're in busy season, you might have to wait around 5 minutes for a teammate reply.*",
      sender: "admin",
      timestamp: new Date(),
    },
  ]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [gifSearch, setGifSearch] = useState("");
  const [currentTime, setCurrentTime] = useState(new Date());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const gifPickerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        scrollToBottom();
      }, 100);
    }
  }, [messages, isOpen]);

  // Cập nhật thời gian thực để hiển thị chính xác
  useEffect(() => {
    setCurrentTime(new Date());
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 30000); // Cập nhật mỗi 30 giây

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      
      // Kiểm tra emoji picker
      if (
        showEmojiPicker &&
        emojiPickerRef.current &&
        !emojiPickerRef.current.contains(target) &&
        !target.closest('.chat-input-icon')
      ) {
        setShowEmojiPicker(false);
      }
      
      // Kiểm tra GIF picker
      if (
        showGifPicker &&
        gifPickerRef.current &&
        !gifPickerRef.current.contains(target) &&
        !target.closest('.gif-button')
      ) {
        setShowGifPicker(false);
      }
    };

    if (showEmojiPicker || showGifPicker) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showEmojiPicker, showGifPicker]);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Vui lòng chọn file ảnh');
      return;
    }

    const imageUrl = URL.createObjectURL(file);

    const newMessage: Message = {
      id: Date.now().toString(),
      text: message || '',
      sender: "user",
      timestamp: new Date(),
      imageUrl: imageUrl,
    };

    setMessages((prev) => [...prev, newMessage]);
    setMessage("");

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    setTimeout(() => {
      const adminResponse: Message = {
        id: (Date.now() + 1).toString(),
        text: "Cảm ơn bạn đã gửi ảnh! Tôi sẽ xem xét và phản hồi sớm nhất có thể. 😊",
        sender: "admin",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, adminResponse]);
    }, 1000);
  };

  const handleSendMessage = () => {
    if (!message.trim()) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      text: message.trim(),
      sender: "user",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, newMessage]);
    setMessage("");
    
    setShowEmojiPicker(false);
    setShowGifPicker(false);

    setTimeout(() => {
      const adminResponse: Message = {
        id: (Date.now() + 1).toString(),
        text: "Cảm ơn bạn đã liên hệ! Tôi sẽ hỗ trợ bạn ngay. 😊",
        sender: "admin",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, adminResponse]);
    }, 1000);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const emojis = [
    "😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂", "🙂", "🙃",
    "😉", "😊", "😇", "🥰", "😍", "🤩", "😘", "😗", "😚", "😙",
    "😋", "😛", "😜", "🤪", "😝", "🤑", "🤗", "🤭", "🤫", "🤔",
    "🤐", "🤨", "😐", "😑", "😶", "😏", "😒", "🙄", "😬", "🤥",
    "😌", "😔", "😪", "🤤", "😴", "😷", "🤒", "🤕", "🤢", "🤮",
    "🤧", "🥵", "🥶", "😶‍🌫️", "😵", "😵‍💫", "🤯", "🤠", "🥳", "😎",
    "👍", "👎", "👌", "✌️", "🤞", "🤟", "🤘", "🤙", "👈", "👉",
    "👆", "👇", "☝️", "👋", "🤚", "🖐️", "✋", "🖖", "👏", "🙌",
    "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔",
    "❣️", "💕", "💞", "💓", "💗", "💖", "💘", "💝", "💟", "☮️",
    "🎉", "🎊", "🎈", "🎁", "🏆", "🥇", "🥈", "🥉", "⚽", "🏀",
    "🎯", "🎮", "🎲", "🃏", "🀄", "🎴", "🎨", "🖼️", "🎭", "🎪",
  ];

  const gifs = [
    "https://media.giphy.com/media/3o7aCTPPm4OHfRLSH6/giphy.gif",
    "https://media.giphy.com/media/l0MYC0LajbaPoEADu/giphy.gif",
    "https://media.giphy.com/media/3o7abldb0nBfZ9s3yE/giphy.gif",
    "https://media.giphy.com/media/l0HlBO7eyXzSZkJri/giphy.gif",
    "https://media.giphy.com/media/26u4cqiYI30juCOGY/giphy.gif",
    "https://media.giphy.com/media/3o7aCPqHOFzX5zLhzy/giphy.gif",
    "https://media.giphy.com/media/26BRuo6sLetdllPAQ/giphy.gif",
    "https://media.giphy.com/media/3o7aCTPPm4OHfRLSH6/giphy.gif",
    "https://media.giphy.com/media/l0MYC0LajbaPoEADu/giphy.gif",
    "https://media.giphy.com/media/3o7abldb0nBfZ9s3yE/giphy.gif",
    "https://media.giphy.com/media/l0HlBO7eyXzSZkJri/giphy.gif",
    "https://media.giphy.com/media/26u4cqiYI30juCOGY/giphy.gif",
    "https://media.giphy.com/media/3o7aCPqHOFzX5zLhzy/giphy.gif",
    "https://media.giphy.com/media/26BRuo6sLetdllPAQ/giphy.gif",
    "https://media.giphy.com/media/3o7aCTPPm4OHfRLSH6/giphy.gif",
    "https://media.giphy.com/media/l0MYC0LajbaPoEADu/giphy.gif",
    "https://media.giphy.com/media/3o7abldb0nBfZ9s3yE/giphy.gif",
    "https://media.giphy.com/media/l0HlBO7eyXzSZkJri/giphy.gif",
    "https://media.giphy.com/media/26u4cqiYI30juCOGY/giphy.gif",
    "https://media.giphy.com/media/3o7aCPqHOFzX5zLhzy/giphy.gif",
  ];

  const formatTime = (date: Date) => {
    const now = currentTime;
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 0) {
      return "Just now";
    }
    
    if (diffInSeconds < 60) {
      return "Just now";
    }
    
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
      return `${diffInMinutes}m`;
    }
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    return `${diffInHours}h`;
  };

  return (
    <>
      {/* Chat Widget Button - Logo ở góc dưới bên phải */}
      {!isOpen && (
        <button
          className="admin-chat-widget-button"
          onClick={() => setIsOpen(true)}
          aria-label="Open chat with admin"
        >
          <div className="chat-button-avatar">
            <MessageCircle size={28} />
          </div>
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div
          className="admin-chat-widget"
          ref={chatContainerRef}
        >
          {/* Header */}
          <div className="chat-header">
            <div className="chat-header-info">
              <div className="chat-header-avatar">
                <img 
                  src="/Logo.png" 
                  alt="Tickzy" 
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    const fallback = target.nextElementSibling as HTMLElement;
                    if (fallback) fallback.style.display = 'flex';
                  }}
                />
                <MessageCircle size={32} style={{ display: 'none' }} />
              </div>
              <div className="chat-header-text">
                <div className="chat-header-name">Tickzy</div>
                <div className="chat-header-subtitle">
                  <span className="chat-status-dot"></span>
                  Online
                </div>
              </div>
            </div>

            <div className="chat-header-actions">
              <button
                className="chat-header-action"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="chat-messages">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`chat-message ${msg.sender === "user" ? "user-message" : "admin-message"}`}
              >
                <div className="message-bubble">
                  {msg.imageUrl && (
                    <div className="message-image">
                      <img src={msg.imageUrl} alt="Uploaded" />
                    </div>
                  )}
                  {msg.text && msg.text.trim() && (
                    <div className="message-text">{msg.text}</div>
                  )}
                  <div className="message-meta">
                    {msg.sender === "admin" ? (
                      <>
                        Tickzy • {formatTime(msg.timestamp)}
                      </>
                    ) : (
                      <>
                        You • {formatTime(msg.timestamp)}
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* GIF Picker */}
          {showGifPicker && (
            <div className="gif-picker" ref={gifPickerRef}>
              <div className="gif-picker-search">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Search GIFs..."
                  value={gifSearch}
                  onChange={(e) => setGifSearch(e.target.value)}
                />
              </div>
              <div className="gif-picker-grid">
                {gifs.map((gif, index) => (
                  <div
                    key={index}
                    className="gif-item"
                    onClick={() => {
                      setMessage((prev) => prev + ` [GIF ${index + 1}]`);
                      setShowGifPicker(false);
                    }}
                  >
                    <img src={gif} alt={`GIF ${index + 1}`} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Emoji Picker */}
          {showEmojiPicker && (
            <div className="emoji-picker" ref={emojiPickerRef}>
              <div className="emoji-picker-search">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Search emoji..."
                />
              </div>
              <div className="emoji-picker-section">
                <div className="emoji-section-title">FREQUENTLY USED</div>
                <div className="emoji-grid">
                  {emojis.map((emoji, index) => (
                    <button
                      key={index}
                      className="emoji-item"
                      onClick={() => {
                        setMessage((prev) => prev + emoji);
                        setShowEmojiPicker(false);
                      }}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Input Area */}
          <div className="chat-input-container">
            <div className="chat-input-wrapper">
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
              <button
                className="chat-input-icon paperclip-icon"
                onClick={() => {
                  setShowGifPicker(false);
                  setShowEmojiPicker(false);
                  fileInputRef.current?.click();
                }}
                aria-label="Attach file"
              >
                <Paperclip size={18} />
              </button>
              <button
                className="chat-input-icon"
                onClick={() => {
                  setShowGifPicker(false);
                  setShowEmojiPicker(!showEmojiPicker);
                }}
                aria-label="Add emoji"
              >
                <Smile size={18} />
              </button>
              <button
                className="chat-input-icon gif-button"
                onClick={() => {
                  setShowEmojiPicker(false);
                  setShowGifPicker(!showGifPicker);
                }}
                aria-label="Add GIF"
              >
                GIF
              </button>
              <input
                type="text"
                className="chat-input"
                placeholder="Message..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                onFocus={() => {
                  setShowEmojiPicker(false);
                  setShowGifPicker(false);
                }}
              />
              <button
                className="chat-send-button"
                onClick={handleSendMessage}
                disabled={!message.trim()}
                aria-label="Send message"
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Minimize Button - Nút tắt chat ở góc dưới */}
      {isOpen && (
        <button
          className="admin-chat-minimize-button"
          onClick={() => setIsOpen(false)}
          aria-label="Minimize chat"
        >
          <ChevronDown size={20} />
        </button>
      )}
    </>
  );
};

export default AdminChatWidget;

