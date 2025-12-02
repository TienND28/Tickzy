import React, { useState, useEffect } from 'react';
import { useAppSelector } from '../../../hooks/reduxHooks';
import AdminPageHeader from '../../../components/layout/admin/adminPageHeader/AdminPageHeader';
import ConversationList from './components/ConversationList';
import ConversationView from './components/ConversationView';
import { chatService, ChatConversation, ChatMessage } from '../../../services/chatService';
import { socketChatService, SocketMessage } from '../../../services/socketChatService';
import './MessagesPage.scss';

// Frontend message format
interface Message {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: string;
  isRead: boolean;
}

// Frontend conversation format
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

const MessagesPage: React.FC = () => {
  const currentUser = useAppSelector((state) => state.auth.user);
  const [activeTab, setActiveTab] = useState<'organizer' | 'attendee'>('organizer');
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);

  // Connect Socket.IO khi component mount
  useEffect(() => {
    console.log('[MessagesPage] Setting up Socket.IO...');
    
    // Đảm bảo cookie được set trước khi connect
    const token = localStorage.getItem('auth_token');
    if (token) {
      // Set cookie ngay lập tức
      document.cookie = `jwt=${token}; path=/; SameSite=Lax; ${window.location.protocol === 'https:' ? 'Secure;' : ''}`;
    }
    
    socketChatService.connect();
    
    // Setup listener cho tin nhắn mới (sử dụng message:new event)
    const handleReceiveMessage = (message: SocketMessage) => {
      console.log('[MessagesPage] Received message via Socket.IO:', message);
      
      // Nếu message thuộc conversation đang được chọn, thêm vào UI
      if (selectedConversationId === message.conversationId) {
        // Kiểm tra nếu message từ chính user hiện tại (admin) - đã được xử lý trong sendMessage
        const isFromCurrentUser = currentUser && (
          message.sender._id === currentUser.id || 
          message.sender.email === currentUser.email
        );
        
        // Nếu là message từ chính mình, bỏ qua vì đã được xử lý trong sendMessage promise
        if (isFromCurrentUser) {
          console.log('[MessagesPage] Ignoring own message from Socket.IO (already handled in sendMessage)');
          return;
        }
        
        const newMessage: Message = {
          id: message._id,
          senderId: message.sender._id,
          senderName: message.sender.name || message.sender.email,
          content: message.text,
          timestamp: message.createdAt,
          isRead: message.readBy?.length > 0,
        };

        setSelectedConversation((prev) => {
          if (!prev || prev.id !== message.conversationId) return prev;
          
          // Tránh duplicate - kiểm tra kỹ hơn
          if (prev.messages.some((m) => m.id === message._id)) {
            console.log('[MessagesPage] Message already exists, skipping:', message._id);
            return prev;
          }
          
          // Thêm tin nhắn mới và sort lại theo timestamp (mới nhất ở dưới)
          const updatedMessages = [...prev.messages, newMessage].sort(
            (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
          );
          
          return {
            ...prev,
            messages: updatedMessages,
          };
        });
      }

      // Update conversation list nếu message thuộc conversation trong list
      setConversations((prev) => {
        const existingConv = prev.find((conv) => conv.id === message.conversationId);
        
        // Tính unreadCount: nếu message không từ admin và conversation không đang được chọn
        const isFromAdmin = message.sender?.role === 'admin';
        const isSelected = selectedConversationId === message.conversationId;
        const shouldIncrementUnread = !isFromAdmin && !isSelected;
        
        if (existingConv) {
          // Conversation đã có trong list, update nó
          return prev.map((conv) => {
            if (conv.id === message.conversationId) {
              return {
                ...conv,
                lastMessage: message.text,
                lastMessageTime: new Date(message.createdAt).toLocaleString('vi-VN'),
                unreadCount: shouldIncrementUnread ? (conv.unreadCount || 0) + 1 : conv.unreadCount || 0,
              };
            }
            return conv;
          });
        } else {
          // Conversation chưa có trong list, thêm vào nếu message từ organizer/attendee và match activeTab
          if (!isFromAdmin && message.sender?.role) {
            const senderRole = message.sender.role;
            const userType = senderRole === 'organizer' ? 'organizer' : senderRole === 'attendee' ? 'attendee' : null;
            
            if (userType === activeTab) {
              const newConv: Conversation = {
                id: message.conversationId,
                userId: message.sender._id,
                userName: message.sender.name || message.sender.email,
                userAvatar: message.sender.avatar,
                userType: userType,
                lastMessage: message.text,
                lastMessageTime: new Date(message.createdAt).toLocaleString('vi-VN'),
                unreadCount: shouldIncrementUnread ? 1 : 0,
                messages: [],
              };
              
              console.log('[MessagesPage] Adding new conversation from message:', newConv);
              return [...prev, newConv];
            }
          }
          return prev;
        }
      });
    };

    // Setup listener ngay lập tức - socket sẽ tự động setup khi connect
    socketChatService.onMessageNew(handleReceiveMessage);

    // Cleanup khi unmount
    return () => {
      console.log('[MessagesPage] Cleaning up Socket.IO listeners');
      socketChatService.offReceiveMessage(handleReceiveMessage);
    };
  }, [selectedConversationId, activeTab, currentUser]);

  // Join conversation room khi select conversation
  useEffect(() => {
    if (selectedConversationId) {
      console.log('[MessagesPage] Joining conversation room:', selectedConversationId);
      socketChatService.joinRoom(selectedConversationId);
      
      return () => {
        console.log('[MessagesPage] Leaving conversation room:', selectedConversationId);
        socketChatService.leaveRoom(selectedConversationId);
      };
    }
  }, [selectedConversationId]);

  // Map API conversation to frontend format
  const mapConversation = (conv: ChatConversation): Conversation | null => {
    console.log('[MessagesPage] Mapping conversation:', conv);
    
    let otherUser = conv.otherUser;
    
    if (!otherUser && conv.members && conv.members.length > 0) {
      console.log('[MessagesPage] No otherUser, searching in members:', conv.members);
      otherUser = conv.members.find((m) => m.role !== 'admin');
      console.log('[MessagesPage] Found otherUser from members:', otherUser);
    }

    if (!otherUser) {
      console.warn('[MessagesPage] No otherUser found in conversation:', {
        conversationId: conv._id,
        hasOtherUser: !!conv.otherUser,
        membersCount: conv.members?.length || 0,
      });
      return null;
    }

    if (otherUser.role !== 'organizer' && otherUser.role !== 'attendee') {
      console.warn('[MessagesPage] otherUser is not organizer/attendee:', otherUser);
      return null;
    }

    const lastMsg = conv.lastMessage;

    const mapped: Conversation = {
      id: conv._id,
      userId: otherUser._id,
      userName: otherUser.name || otherUser.email,
      userAvatar: otherUser.avatar,
      userType: otherUser.role as 'organizer' | 'attendee',
      lastMessage: lastMsg?.text || '',
      lastMessageTime: lastMsg?.createdAt
        ? new Date(lastMsg.createdAt).toLocaleString('vi-VN')
        : '',
      unreadCount: 0,
      messages: [],
    };

    console.log('[MessagesPage] Mapped conversation:', mapped);
    return mapped;
  };

  // Map API message to frontend format
  const mapMessage = (msg: ChatMessage): Message => ({
    id: msg._id,
    senderId: msg.sender._id,
    senderName: msg.sender.name || msg.sender.email,
    content: msg.text,
    timestamp: msg.createdAt,
    isRead: msg.readBy?.length > 0,
  });

  // Fetch conversations từ API
  useEffect(() => {
    const fetchConversations = async () => {
      try {
        setLoading(true);
        console.log(`[MessagesPage] Fetching conversations for tab: ${activeTab}`);
        const data = await chatService.getConversations(activeTab);
        console.log(`[MessagesPage] Received conversations:`, data);
        
        const mapped: Conversation[] = data
          .map(mapConversation)
          .filter((conv): conv is Conversation => conv !== null)
          .filter((conv) => conv.userType === activeTab);
        
        console.log(`[MessagesPage] Mapped conversations (after filter):`, mapped);
        setConversations(mapped);
      } catch (error: any) {
        console.error('Error fetching conversations:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchConversations();
    
    // Không dùng polling - chỉ dựa vào Socket.IO realtime
    // Socket.IO sẽ tự động update khi có tin nhắn mới
  }, [activeTab]);

  // Fetch messages khi select conversation
  useEffect(() => {
    if (!selectedConversationId) {
      setSelectedConversation(null);
      return;
    }

    const fetchMessages = async () => {
      try {
        console.log('[MessagesPage] Fetching messages for conversation:', selectedConversationId);
        const response = await chatService.getMessages(selectedConversationId);
        console.log('[MessagesPage] Received messages response:', response);
        
        // Map và sort messages theo timestamp tăng dần (cũ nhất ở trên, mới nhất ở dưới)
        const messages: Message[] = response.data
          .map(mapMessage)
          .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

        const conv = conversations.find((c) => c.id === selectedConversationId);
        if (!conv) {
          console.error('[MessagesPage] Conversation not found in list');
          return;
        }

        const updatedConv: Conversation = {
          ...conv,
          messages,
        };
        console.log('[MessagesPage] Setting selectedConversation with messages:', {
          conversationId: updatedConv.id,
          messagesCount: updatedConv.messages.length,
        });
        setSelectedConversation(updatedConv);
      } catch (error: any) {
        console.error('[MessagesPage] Error fetching messages:', error);
      }
    };

    fetchMessages();
  }, [selectedConversationId, conversations]);

  const handleSelectConversation = (conversationId: string) => {
    setSelectedConversationId(conversationId);
    
    // Reset unreadCount khi chọn conversation
    setConversations((prev) => {
      return prev.map((conv) => {
        if (conv.id === conversationId) {
          return { ...conv, unreadCount: 0 };
        }
        return conv;
      });
    });
  };

  const handleSendMessage = async (content: string) => {
    if (!selectedConversationId || !currentUser) return;

    // Optimistic update: thêm message vào UI ngay lập tức (không đợi server)
    const tempMessage: Message = {
      id: `temp_${Date.now()}`,
      senderId: currentUser.id || 'admin',
      senderName: currentUser.name || currentUser.email || 'Admin',
      content: content,
      timestamp: new Date().toISOString(),
      isRead: false,
    };

    // Update UI ngay lập tức
    if (selectedConversation) {
      const updatedMessages = [...selectedConversation.messages, tempMessage].sort(
        (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      );
      setSelectedConversation({
        ...selectedConversation,
        messages: updatedMessages,
      });
    }

    // Gửi qua Socket.IO ngay lập tức (không block UI)
    socketChatService.sendMessage(selectedConversationId, content)
      .then((savedMessage) => {
        console.log('[MessagesPage] Message sent via Socket.IO:', savedMessage);

        // Thay thế temp message bằng message thật từ server
        if (selectedConversation) {
          const realMessage: Message = {
            id: savedMessage._id,
            senderId: savedMessage.sender._id,
            senderName: savedMessage.sender.name || savedMessage.sender.email,
            content: savedMessage.text,
            timestamp: savedMessage.createdAt,
            isRead: savedMessage.readBy?.length > 0,
          };

          setSelectedConversation((prev) => {
            if (!prev) return prev;
            
            // Loại bỏ temp message và đảm bảo không có duplicate
            const filtered = prev.messages.filter((m) => 
              m.id !== tempMessage.id && m.id !== realMessage.id
            );
            
            // Thêm real message và sort lại theo timestamp (mới nhất ở dưới)
            const updatedMessages = [...filtered, realMessage].sort(
              (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
            );
            
            return {
              ...prev,
              messages: updatedMessages,
            };
          });
        }
      })
      .catch((error: any) => {
        console.error('[MessagesPage] Error sending message:', error);
      
        // Xóa temp message nếu gửi thất bại
        if (selectedConversation) {
          setSelectedConversation((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              messages: prev.messages.filter((m) => m.id !== tempMessage.id),
            };
          });
        }
        
        // Fallback: thử gửi qua API
        chatService.sendMessage(selectedConversationId, content)
          .then((savedMessage) => {
            console.log('[MessagesPage] Message sent via API (fallback):', savedMessage);
            
            // Thêm message vào UI
            if (selectedConversation) {
              const newMessage: Message = {
                id: savedMessage._id,
                senderId: savedMessage.sender._id,
                senderName: savedMessage.sender.name || savedMessage.sender.email,
                content: savedMessage.text,
                timestamp: savedMessage.createdAt,
                isRead: savedMessage.readBy?.length > 0,
              };
              
              setSelectedConversation((prev) => {
                if (!prev) return prev;
                
                // Kiểm tra duplicate trước khi thêm
                if (prev.messages.some((m) => m.id === newMessage.id)) {
                  console.log('[MessagesPage] Message already exists in fallback, skipping:', newMessage.id);
                  return prev;
                }
                
                // Sort lại theo timestamp (mới nhất ở dưới)
                const updatedMessages = [...prev.messages, newMessage].sort(
                  (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
                );
                return {
                  ...prev,
                  messages: updatedMessages,
                };
              });
            }
          })
          .catch((apiError: any) => {
            console.error('[MessagesPage] API fallback also failed:', apiError);
          });
      });
  };

  // Filter conversations by active tab
  const filteredConversations = conversations.filter(
    (conv) => conv.userType === activeTab
  );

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
          {loading ? (
            <div className="loading-state">
              <p>Đang tải...</p>
            </div>
          ) : (
            <>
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
                    currentUserId={currentUser?.id}
                  />
                </div>
              )}

              {/* Empty State */}
              {!selectedConversationId && filteredConversations.length === 0 && (
                <div className="empty-state">
                  <p>Chưa có cuộc trò chuyện nào với {activeTab === 'organizer' ? 'Ban Tổ Chức' : 'Người Tham Dự'}</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessagesPage;
