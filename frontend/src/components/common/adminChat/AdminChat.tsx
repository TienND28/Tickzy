import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  X,
  Paperclip,
  Smile,
  Send,
  Search,
  MessageCircle,
  ChevronDown,
} from "lucide-react";
import { useAppSelector } from "../../../hooks/reduxHooks";
import { chatService, ChatMessage } from "../../../services/chatService";
import { socketChatService, SocketMessage } from "../../../services/socketChatService";
import "./AdminChat.scss";

interface Message {
  id: string | number;
  text: string;
  sender: "user" | "admin";
  timestamp: Date | string;
  imageUrl?: string;
  time?: string; // For fullPage mode
}

interface GifItem {
  url: string;
  tags: string[];
}

interface AdminChatProps {
  mode?: "fullPage" | "widget";
  initialMessages?: Message[];
}

// GIF database với tags để search
const GIF_DATABASE: GifItem[] = [
  { url: "https://media.giphy.com/media/3o7aCTPPm4OHfRLSH6/giphy.gif", tags: ["hi", "hello", "greeting", "wave"] },
  { url: "https://media.giphy.com/media/l0MYC0LajbaPoEADu/giphy.gif", tags: ["hey", "greeting", "hello", "there"] },
  { url: "https://media.giphy.com/media/3o7abldb0nBfZ9s3yE/giphy.gif", tags: ["happy", "excited", "celebration", "joy"] },
  { url: "https://media.giphy.com/media/l0HlBO7eyXzSZkJri/giphy.gif", tags: ["thank", "thanks", "grateful", "appreciate"] },
  { url: "https://media.giphy.com/media/26u4cqiYI30juCOGY/giphy.gif", tags: ["love", "heart", "like", "romance"] },
  { url: "https://media.giphy.com/media/3o7aCPqHOFzX5zLhzy/giphy.gif", tags: ["yes", "ok", "thumbs up", "agree", "okay"] },
  { url: "https://media.giphy.com/media/26BRuo6sLetdllPAQ/giphy.gif", tags: ["no", "nope", "disagree", "negative"] },
  { url: "https://media.giphy.com/media/3oKIPnAiaMCws8nOsE/giphy.gif", tags: ["goodbye", "bye", "see you", "farewell"] },
  { url: "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif", tags: ["sorry", "apologize", "oops", "my bad"] },
  { url: "https://media.giphy.com/media/l0HlO3H9XCiQgJvS0/giphy.gif", tags: ["congrats", "congratulations", "well done", "success"] },
  { url: "https://media.giphy.com/media/26BRv0ThflVHCGYwM/giphy.gif", tags: ["laugh", "funny", "haha", "lol"] },
  { url: "https://media.giphy.com/media/3o7aD2saal8txnedRK/giphy.gif", tags: ["sleep", "tired", "bedtime", "zzz"] },
  { url: "https://media.giphy.com/media/l0HlNQ03J5JxX6lva/giphy.gif", tags: ["work", "busy", "working", "office"] },
  { url: "https://media.giphy.com/media/l0MYC6FjuhMCrydrS/giphy.gif", tags: ["coffee", "morning", "wake up", "caffeine"] },
  { url: "https://media.giphy.com/media/l0HlQyvMf3HckyhNK/giphy.gif", tags: ["food", "eat", "yummy", "hungry", "delicious"] },
  { url: "https://media.giphy.com/media/3o7aCSPqXE5C6T8tBC/giphy.gif", tags: ["party", "celebrate", "fun", "dance"] },
  { url: "https://media.giphy.com/media/l0HlQ5jZ7vB2lZdKE/giphy.gif", tags: ["dance", "music", "dancing", "move", "groove"] },
  { url: "https://media.giphy.com/media/l0MYNfRLQ8KWyTg0E/giphy.gif", tags: ["cry", "sad", "tears", "upset"] },
  { url: "https://media.giphy.com/media/l0HlSH6RkY0PQyTu8/giphy.gif", tags: ["angry", "mad", "upset", "furious"] },
  { url: "https://media.giphy.com/media/3o7aD3ijN2jDOuUxvG/giphy.gif", tags: ["surprised", "wow", "shock", "amazed"] },
  { url: "https://media.giphy.com/media/l0MYBe7kOShJh0KfK/giphy.gif", tags: ["thinking", "hmm", "ponder", "consider"] },
  { url: "https://media.giphy.com/media/l0HlQt5F2MhV8FHP2/giphy.gif", tags: ["clap", "applause", "bravo", "cheer"] },
  { url: "https://media.giphy.com/media/l0HlQwGP3xLJhR9XW/giphy.gif", tags: ["fire", "awesome", "amazing", "lit", "hot"] },
];

const AdminChat: React.FC<AdminChatProps> = ({ 
  mode = "widget",
  initialMessages 
}) => {
  const currentUser = useAppSelector((state) => state.auth.user);
  const [isOpen, setIsOpen] = useState(mode === "fullPage");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>(initialMessages || []);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [gifSearch, setGifSearch] = useState("");
  const [currentTime, setCurrentTime] = useState(new Date());
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const gifPickerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Map API message to frontend format
  const mapMessage = useCallback((msg: ChatMessage | SocketMessage): Message => {
    const currentUserId = currentUser?.id;
    const senderId = msg.sender._id;
    const isFromCurrentUser = currentUserId ? senderId === currentUserId : false;
    const now = mode === "fullPage" 
      ? new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : new Date();
    
    return {
      id: msg._id,
      text: msg.text,
      sender: isFromCurrentUser ? "user" : "admin",
      timestamp: msg.createdAt || new Date().toISOString(),
      ...(mode === "fullPage" && { time: typeof now === "string" ? now : now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }),
    };
  }, [currentUser?.id, mode]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen && messages.length > 0) {
      // Scroll xuống tin nhắn mới nhất sau khi messages được update
      setTimeout(() => {
        scrollToBottom();
      }, 100);
    }
  }, [messages, isOpen]);

  // Connect Socket.IO và fetch conversation/messages khi component mount hoặc mở chat
  useEffect(() => {
    if (!isOpen || !currentUser) return;

    const initializeChat = async () => {
      try {
        setLoading(true);
        console.log('[AdminChat] Initializing chat...');

        // Connect Socket.IO
        socketChatService.connect();

        // Tạo hoặc lấy support conversation
        let convId = conversationId;
        if (!convId) {
          console.log('[AdminChat] Creating/fetching support conversation...');
          const conversation = await chatService.createSupportConversation();
          convId = conversation._id;
          setConversationId(convId);
          console.log('[AdminChat] Conversation ID:', convId);
        }

        // Fetch messages
        if (convId) {
          console.log('[AdminChat] Fetching messages for conversation:', convId);
          const response = await chatService.getMessages(convId);
          console.log('[AdminChat] Received messages:', response.data);
          
          // Map và sort messages theo timestamp tăng dần (cũ nhất ở trên, mới nhất ở dưới)
          const mappedMessages = response.data
            .map(mapMessage)
            .sort((a, b) => {
              const timeA = typeof a.timestamp === 'string' ? new Date(a.timestamp).getTime() : a.timestamp.getTime();
              const timeB = typeof b.timestamp === 'string' ? new Date(b.timestamp).getTime() : b.timestamp.getTime();
              return timeA - timeB;
            });
          setMessages(mappedMessages);

          // Mark conversation as read và reset unread count khi mở widget
          if (mode === "widget" && convId) {
            try {
              await chatService.markAsRead(convId);
              setUnreadCount(0);
              console.log('[AdminChat] Marked conversation as read');
            } catch (error: any) {
              console.error('[AdminChat] Error marking as read:', error);
            }
          }
        }
      } catch (error: any) {
        console.error('[AdminChat] Error initializing chat:', error);
        // Nếu lỗi, vẫn hiển thị welcome message nếu chưa có message nào
        setMessages((prev) => {
          if (prev.length === 0) {
            return [{
              id: "welcome",
              text: mode === "widget" 
                ? "Hey! 👋\n\nFor the quickest support, Please ask your full question here. ✨\n\nYou'll be answered instantly by Tickzy, your virtual customer support sidekick, here to lend a hand.\n\n*If you'd rather chat with a real human, just say the word. As we're in busy season, you might have to wait around 5 minutes for a teammate reply.*"
                : "Xin chào! Tôi có thể giúp gì cho bạn?",
              sender: "admin",
              timestamp: new Date(),
              ...(mode === "fullPage" && { time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }),
            }];
          }
          return prev;
        });
      } finally {
        setLoading(false);
      }
    };

    initializeChat();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, currentUser?.id]);

  // Reset unread count khi mở widget
  const handleOpenWidget = () => {
    setIsOpen(true);
    setUnreadCount(0);
  };

  // Fetch unread count từ conversations và setup Socket.IO listener cho unread count (widget mode)
  useEffect(() => {
    if (mode !== "widget" || !currentUser) return;

    // Connect Socket.IO nếu chưa connect
    socketChatService.connect();

    const fetchUnreadCount = async () => {
      try {
        console.log('[AdminChat] Fetching unread count...');
        const conversations = await chatService.getConversations();
        
        // Tính tổng unread count từ tất cả conversations
        const totalUnread = conversations.reduce((sum: number, conv: any) => {
          const count = conv.unreadCount || 0;
          return sum + count;
        }, 0);
        
        console.log('[AdminChat] Total unread count:', totalUnread);
        setUnreadCount(totalUnread);
      } catch (error: any) {
        console.error('[AdminChat] Error fetching unread count:', error);
      }
    };

    // Fetch ngay lập tức
    fetchUnreadCount();
    
    // Listener cho tin nhắn mới (khi widget đóng)
    const handleNewMessage = (socketMsg: SocketMessage) => {
      if (!isOpen && mode === "widget") {
        const currentUserId = currentUser?.id;
        const senderId = socketMsg.sender._id;
        // Chỉ tăng nếu không phải tin nhắn từ user hiện tại
        if (currentUserId && senderId !== currentUserId) {
          console.log('[AdminChat] New message received, updating unread count');
          setUnreadCount((prev) => prev + 1);
        }
      }
    };

    // Setup listener cho message:new
    socketChatService.onMessageNew(handleNewMessage);
    
    // Polling mỗi 10 giây để cập nhật unread count (backup)
    const interval = setInterval(fetchUnreadCount, 10000);
    
    return () => {
      clearInterval(interval);
      socketChatService.offReceiveMessage(handleNewMessage);
    };
  }, [mode, isOpen, currentUser]);

  // Join conversation room và setup Socket.IO listener
  useEffect(() => {
    if (!isOpen || !conversationId) return;

    // Join conversation room để nhận message:new event
    console.log('[AdminChat] Joining conversation room:', conversationId);
    socketChatService.joinRoom(conversationId);

    const handleReceiveMessage = (socketMsg: SocketMessage) => {
      console.log('[AdminChat] ✅ Received message via Socket.IO:', socketMsg);
      
      // Chỉ xử lý message từ conversation này
      if (socketMsg.conversationId === conversationId) {
        const newMessage = mapMessage(socketMsg);
        setMessages((prev) => {
          // Tránh duplicate
          if (prev.some((m) => m.id === socketMsg._id)) return prev;
          
          // Thêm tin nhắn mới và sort lại theo timestamp (mới nhất ở dưới)
          const updatedMessages = [...prev, newMessage].sort((a, b) => {
            const timeA = typeof a.timestamp === 'string' ? new Date(a.timestamp).getTime() : a.timestamp.getTime();
            const timeB = typeof b.timestamp === 'string' ? new Date(b.timestamp).getTime() : b.timestamp.getTime();
            return timeA - timeB;
          });
          return updatedMessages;
        });

      }
    };

    // Sử dụng onMessageNew để nhận cả message:new và receive_message
    socketChatService.onMessageNew(handleReceiveMessage);

    return () => {
      console.log('[AdminChat] Cleaning up Socket.IO listeners');
      socketChatService.offReceiveMessage(handleReceiveMessage);
    };
  }, [isOpen, conversationId, mapMessage, mode, currentUser]);

  useEffect(() => {
    setCurrentTime(new Date());
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      
      if (
        showEmojiPicker &&
        emojiPickerRef.current &&
        !emojiPickerRef.current.contains(target) &&
        !target.closest('.chat-input-icon')
      ) {
        setShowEmojiPicker(false);
      }
      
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
    const now = mode === "fullPage" 
      ? new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : new Date();

    const newMessage: Message = {
      id: Date.now(),
      text: message || '',
      sender: "user",
      timestamp: new Date(),
      ...(mode === "fullPage" && { time: typeof now === "string" ? now : now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }),
      imageUrl: imageUrl,
    };

    setMessages((prev) => [...prev, newMessage]);
    setMessage("");

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    setTimeout(() => {
      const adminResponse: Message = {
        id: Date.now() + 1,
        text: mode === "fullPage" 
          ? "Cảm ơn bạn đã gửi ảnh! Tôi sẽ xem xét và phản hồi sớm nhất có thể. 😊"
          : "Cảm ơn bạn đã gửi ảnh! Tôi sẽ xem xét và phản hồi sớm nhất có thể. 😊",
        sender: "admin",
        timestamp: new Date(),
        ...(mode === "fullPage" && { time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }),
      };
      setMessages((prev) => [...prev, adminResponse]);
    }, 1000);
  };

  const handleSendMessage = async () => {
    if (!message.trim() || !conversationId || !currentUser) return;

    const messageText = message.trim();
    setMessage("");
    setShowEmojiPicker(false);
    setShowGifPicker(false);

    // Optimistic update: thêm message vào UI ngay lập tức
    const now = mode === "fullPage" 
      ? new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : new Date();

    const tempMessage: Message = {
      id: `temp_${Date.now()}`,
      text: messageText,
      sender: "user",
      timestamp: new Date(),
      ...(mode === "fullPage" && { time: typeof now === "string" ? now : now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }),
    };

    // Update UI ngay lập tức và sort
    setMessages((prev) => {
      const updated = [...prev, tempMessage].sort((a, b) => {
        const timeA = typeof a.timestamp === 'string' ? new Date(a.timestamp).getTime() : a.timestamp.getTime();
        const timeB = typeof b.timestamp === 'string' ? new Date(b.timestamp).getTime() : b.timestamp.getTime();
        return timeA - timeB;
      });
      return updated;
    });

    // Gửi qua Socket.IO ngay lập tức (không block UI)
    socketChatService.sendMessage(conversationId, messageText)
      .then((savedMessage) => {
        console.log('[AdminChat] Message sent via Socket.IO:', savedMessage);

        // Thay thế temp message bằng message thật từ server
        const realMessage = mapMessage(savedMessage);
        setMessages((prev) => {
          const filtered = prev.filter((m) => m.id !== tempMessage.id);
          // Sort lại theo timestamp (mới nhất ở dưới)
          const updatedMessages = [...filtered, realMessage].sort((a, b) => {
            const timeA = typeof a.timestamp === 'string' ? new Date(a.timestamp).getTime() : a.timestamp.getTime();
            const timeB = typeof b.timestamp === 'string' ? new Date(b.timestamp).getTime() : b.timestamp.getTime();
            return timeA - timeB;
          });
          return updatedMessages;
        });
      })
      .catch((error: any) => {
        console.error('[AdminChat] Error sending message:', error);
        
        // Xóa temp message nếu gửi thất bại
        setMessages((prev) => prev.filter((m) => m.id !== tempMessage.id));
        
        // Fallback: thử gửi qua API
        chatService.sendMessage(conversationId, messageText)
          .then((savedMessage) => {
            console.log('[AdminChat] Message sent via API (fallback):', savedMessage);
            
            const realMessage = mapMessage(savedMessage);
            setMessages((prev) => {
              // Sort lại theo timestamp (mới nhất ở dưới)
              const updatedMessages = [...prev, realMessage].sort((a, b) => {
                const timeA = typeof a.timestamp === 'string' ? new Date(a.timestamp).getTime() : a.timestamp.getTime();
                const timeB = typeof b.timestamp === 'string' ? new Date(b.timestamp).getTime() : b.timestamp.getTime();
                return timeA - timeB;
              });
              return updatedMessages;
            });
          })
          .catch((apiError: any) => {
            console.error('[AdminChat] API fallback also failed:', apiError);
            alert(`Không thể gửi tin nhắn. Vui lòng thử lại. Chi tiết: ${apiError.response?.data?.message || apiError.message}`);
          });
      });
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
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

  const filteredGifs = React.useMemo(() => {
    if (!gifSearch.trim()) {
      return GIF_DATABASE.slice(0, 12);
    }
    
    const searchLower = gifSearch.toLowerCase().trim();
    const matched = GIF_DATABASE.filter(gif => 
      gif.tags.some(tag => tag.toLowerCase().includes(searchLower))
    );
    
    return matched.length > 0 ? matched : GIF_DATABASE.slice(0, 12);
  }, [gifSearch]);

  const formatTime = (date: Date | string) => {
    if (mode === "fullPage") {
      return typeof date === "string" ? date : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }

    const dateObj = typeof date === "string" ? new Date(date) : date;
    const now = currentTime;
    const diffInSeconds = Math.floor((now.getTime() - dateObj.getTime()) / 1000);
    
    if (diffInSeconds < 0 || diffInSeconds < 60) {
      return "Just now";
    }
    
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
      return `${diffInMinutes}m`;
    }
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    return `${diffInHours}h`;
  };

  // FullPage mode rendering
  if (mode === "fullPage") {
    return (
      <div className="admin-chat admin-chat-fullpage">
        <div className="chat-header">
          <div className="chat-header-info">
            <div className="chat-header-avatar">A</div>
            <div className="chat-header-text">
              <div className="chat-header-name">Admin Support</div>
              <div className="chat-header-subtitle">
                <span className="chat-status-dot"></span>
                Online
              </div>
            </div>
          </div>
          <div className="chat-header-actions">
            <button className="chat-header-action" title="Search">🔍</button>
            <button className="chat-header-action" title="More">⋯</button>
          </div>
        </div>

        <div className="chat-messages">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`chat-message ${msg.sender === "user" ? "user-message" : "admin-message"}`}
            >
              {msg.sender === "admin" && <div className="chat-msg-avatar">A</div>}
              <div className={`message-bubble ${msg.sender === "user" ? "user-bubble" : "admin-bubble"}`}>
                {msg.imageUrl && (
                  <div className="message-image">
                    <img src={msg.imageUrl} alt="Uploaded" />
                  </div>
                )}
                {msg.text && msg.text.trim() && (
                  <div className="message-text">{msg.text}</div>
                )}
                <div className="message-meta">{msg.time || formatTime(msg.timestamp)}</div>
              </div>
              {msg.sender === "user" && <div className="chat-spacer" />}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="chat-input-container">
          <button className="chat-input-icon" onClick={() => setShowEmojiPicker(!showEmojiPicker)}>😊</button>
          <textarea
            className="chat-input"
            placeholder="Nhập tin nhắn... (Shift+Enter xuống dòng, Enter gửi)"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyPress}
            rows={1}
          />
          <button className="chat-send-button" onClick={handleSendMessage}>
            Gửi
          </button>
        </div>

        {showEmojiPicker && (
          <div className="emoji-picker" ref={emojiPickerRef}>
            <div className="emoji-picker-search">
              <Search size={18} />
              <input type="text" placeholder="Search emoji..." />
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
      </div>
    );
  }

  // Widget mode rendering
  return (
    <>
      {!isOpen && (
        <div className="admin-chat-widget-button-wrapper">
          <button
            className="admin-chat-widget-button"
            onClick={handleOpenWidget}
            aria-label="Open chat with admin"
          >
            <div className="chat-button-avatar">
              <MessageCircle size={28} />
            </div>
          </button>
          {unreadCount > 0 && (
            <span className="unread-badge-widget">{unreadCount > 99 ? '99+' : unreadCount}</span>
          )}
        </div>
      )}

      {isOpen && (
        <div className="admin-chat admin-chat-widget" ref={chatContainerRef}>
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
                  {unreadCount > 0 && (
                    <span className="unread-badge-header">{unreadCount > 99 ? '99+' : unreadCount}</span>
                  )}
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
                      <>Tickzy • {formatTime(msg.timestamp)}</>
                    ) : (
                      <>You • {formatTime(msg.timestamp)}</>
                    )}
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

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
                {filteredGifs.map((gif, index) => (
                  <div
                    key={`${gif.url}-${index}`}
                    className="gif-item"
                    onClick={() => {
                      const newMessage: Message = {
                        id: Date.now(),
                        text: message || "",
                        sender: "user",
                        timestamp: new Date(),
                        imageUrl: gif.url,
                      };
                      setMessages((prev) => [...prev, newMessage]);
                      setMessage("");
                      setShowGifPicker(false);
                    }}
                  >
                    <img src={gif.url} alt={`GIF ${gif.tags.join(", ")}`} />
                  </div>
                ))}
                {filteredGifs.length === 0 && (
                  <div className="gif-empty-state">Không tìm thấy GIF nào</div>
                )}
              </div>
            </div>
          )}

          {showEmojiPicker && (
            <div className="emoji-picker" ref={emojiPickerRef}>
              <div className="emoji-picker-search">
                <Search size={18} />
                <input type="text" placeholder="Search emoji..." />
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

export default AdminChat;

