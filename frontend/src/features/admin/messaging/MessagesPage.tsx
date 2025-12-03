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
  updatedAt?: string; // ISO timestamp để sort
}

const MessagesPage: React.FC = () => {
  const currentUser = useAppSelector((state) => state.auth.user);
  
  // Tự động chọn tab "Ban Tổ Chức" khi vào trang
  const [activeTab, setActiveTab] = useState<'organizer' | 'attendee' | null>('organizer');
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true); // Loading khi vào trang để fetch conversations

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
      
      const newMessage: Message = {
        id: message._id,
        senderId: String(message.sender._id || ''), // Đảm bảo là string
        senderName: message.sender.name || message.sender.email,
        content: message.text,
        timestamp: message.createdAt,
        isRead: message.readBy?.length > 0,
      };

      // Kiểm tra xem message có từ current user không (để tránh duplicate với optimistic update)
      const senderIdStr = String(message.sender._id || '');
      const currentUserIdStr = String(currentUser?.id || '');
      const isFromCurrentUser = currentUser && (
        senderIdStr === currentUserIdStr || 
        message.sender.email === currentUser.email ||
        senderIdStr.toString() === currentUserIdStr.toString()
      );

      // Nếu message thuộc conversation đang được chọn, thêm vào UI
      if (selectedConversationId === message.conversationId) {
        setSelectedConversation((prev) => {
          if (!prev || prev.id !== message.conversationId) return prev;
          
          // Tránh duplicate - kiểm tra kỹ hơn
          if (prev.messages.some((m) => m.id === message._id)) {
            console.log('[MessagesPage] Message already exists, skipping:', message._id);
            return prev;
          }
          
          // Nếu là message từ chính mình, đảm bảo message đã được hiển thị
          // (có thể đã có từ optimistic update hoặc từ sendMessage.then())
          // Chỉ thêm nếu chưa có
          if (isFromCurrentUser) {
            // Kiểm tra xem đã có message này chưa (từ sendMessage.then())
            const alreadyHasMessage = prev.messages.some((m) => m.id === message._id);
            if (alreadyHasMessage) {
              console.log('[MessagesPage] Message from self already exists, skipping Socket.IO update');
              return prev;
            }
            
            // Loại bỏ temp messages (nếu có) và thêm real message
            const filtered = prev.messages.filter((m) => 
              !m.id.startsWith('temp_') && m.id !== message._id
            );
            const updatedMessagesRaw = [...filtered, newMessage];
            // Deduplicate để đảm bảo không có duplicate
            const updatedMessages = deduplicateMessages(updatedMessagesRaw);
            
            console.log('[MessagesPage] Adding message from self via Socket.IO');
            
            return {
              ...prev,
              messages: updatedMessages,
              lastMessage: message.text,
              lastMessageTime: new Date(message.createdAt).toLocaleString('vi-VN'),
              updatedAt: message.createdAt, // Cập nhật updatedAt để sort đúng
            };
          }
          
          // Thêm tin nhắn mới từ người khác - ĐẢM BẢO KHÔNG DUPLICATE
          // Kiểm tra duplicate CHẶT CHẼ hơn theo ID, content, sender và timestamp
          const isDuplicateByID = prev.messages.some((m) => m.id === message._id);
          
          if (isDuplicateByID) {
            console.log('[MessagesPage] ⚠️ Duplicate message ID detected, skipping:', message._id);
            return prev;
          }
          
          // Kiểm tra duplicate theo content + sender + timestamp (trong vòng 1 giây)
          const isDuplicateByContent = prev.messages.some((m) => {
            const sameContent = m.content === message.text;
            const sameSender = m.senderId === String(message.sender._id);
            const timeDiff = Math.abs(
              new Date(m.timestamp).getTime() - new Date(message.createdAt).getTime()
            );
            return sameContent && sameSender && timeDiff < 1000;
          });
          
          if (isDuplicateByContent) {
            console.log('[MessagesPage] ⚠️ Duplicate message (content + sender + timestamp) detected, skipping:', message._id);
            return prev;
          }
          
          // Message không duplicate, thêm vào và deduplicate toàn bộ
          const updatedMessagesRaw = [...prev.messages, newMessage];
          const updatedMessages = deduplicateMessages(updatedMessagesRaw);
          
          console.log('[MessagesPage] ✅ Adding message from other user via Socket.IO:', message._id);
          
          return {
            ...prev,
            messages: updatedMessages,
            lastMessage: message.text,
            lastMessageTime: new Date(message.createdAt).toLocaleString('vi-VN'),
            updatedAt: message.createdAt, // Cập nhật updatedAt để sort đúng
          };
        });
      }

      // Update conversation list
      setConversations((prev) => {
        const existingConv = prev.find((conv) => conv.id === message.conversationId);
        
        // Tính unreadCount: nếu message không từ admin và conversation không đang được chọn
        const isFromAdmin = message.sender?.role === 'admin';
        const isSelected = selectedConversationId === message.conversationId;
        const shouldIncrementUnread = !isFromAdmin && !isSelected;
        
        if (existingConv) {
          // Conversation đã có trong list, update nó và sắp xếp lại
          const updated = prev.map((conv) => {
            if (conv.id === message.conversationId) {
              return {
                ...conv,
                lastMessage: message.text,
                lastMessageTime: new Date(message.createdAt).toLocaleString('vi-VN'),
                unreadCount: shouldIncrementUnread ? (conv.unreadCount || 0) + 1 : (isSelected ? 0 : conv.unreadCount || 0),
                updatedAt: message.createdAt, // Cập nhật updatedAt để sort
              };
            }
            return conv;
          });
          
          // Sắp xếp lại để conversation mới nhất lên trên
          const sorted = sortConversationsByLastMessage(updated);
          console.log('[MessagesPage] ✅ Sorted conversations after new message. First conversation:', sorted[0]?.userName, 'updatedAt:', sorted[0]?.updatedAt);
          return sorted;
        } else {
          // Conversation chưa có trong list - fetch lại từ API để đảm bảo có đầy đủ thông tin
          console.log('[MessagesPage] Conversation not in list, fetching from API:', message.conversationId);
          
          // Xác định userType của sender để fetch đúng tab
          const senderRole = message.sender?.role;
          let senderUserType: 'organizer' | 'attendee' | null = null;
          
          if (senderRole === 'organizer') {
            senderUserType = 'organizer';
          } else if (senderRole === 'attendee') {
            senderUserType = 'attendee';
          }
          
          // Nếu sender là admin, không cần fetch (vì admin là người gửi)
          if (!senderUserType) {
            console.log('[MessagesPage] Sender is admin, no need to fetch conversations');
            return prev;
          }
          
          // Fetch lại conversations cho tab tương ứng với sender
          chatService.getConversations(senderUserType)
            .then((data) => {
              const mapped: Conversation[] = data
                .map(mapConversation)
                .filter((conv): conv is Conversation => conv !== null)
                .filter((conv) => conv.userType === senderUserType);
              
              // Merge với conversations hiện tại (giữ lại conversations của tab khác)
              setConversations((current) => {
                // Tạo map để tránh duplicate conversations
                const conversationMap = new Map<string, Conversation>();
                
                // Thêm conversations của tab khác vào map
                current
                  .filter((conv) => conv.userType !== senderUserType)
                  .forEach((conv) => {
                    conversationMap.set(conv.id, conv);
                  });
                
                // Thêm/update conversations mới fetch vào map (nếu đã có thì update, chưa có thì thêm)
                mapped.forEach((conv) => {
                  const existing = conversationMap.get(conv.id);
                  if (existing) {
                    // Update conversation cũ với data mới (ưu tiên unreadCount và updatedAt mới hơn)
                    conversationMap.set(conv.id, {
                      ...existing,
                      ...conv,
                      // Giữ lại messages nếu conversation đang được chọn
                      messages: existing.id === selectedConversationId ? existing.messages : conv.messages,
                    });
                  } else {
                    conversationMap.set(conv.id, conv);
                  }
                });
                
                // Convert map thành array
                const merged = Array.from(conversationMap.values());
                
                // Sắp xếp conversations theo lastMessageTime (mới nhất lên trên)
                const sorted = sortConversationsByLastMessage(merged);
                
                console.log('[MessagesPage] Merged conversations after new message from', senderUserType, ':', sorted);
                return sorted;
              });
            })
            .catch((error) => {
              console.error('[MessagesPage] Error fetching conversations after new message:', error);
            });
          
          return prev;
        }
      });
    };

    // Setup listener ngay lập tức - socket sẽ tự động setup khi connect
    socketChatService.onMessageNew(handleReceiveMessage);

    // Setup listener cho unread count updates
    const handleUnreadUpdate = (data: { conversationId: string; unreadCount: number }) => {
      console.log('[MessagesPage] Unread count updated:', data);
      setConversations((prev) => {
        const updated = prev.map((conv) =>
          conv.id === data.conversationId ? { ...conv, unreadCount: data.unreadCount } : conv
        );
        // Sắp xếp lại để đảm bảo thứ tự đúng
        return sortConversationsByLastMessage(updated);
      });
    };

    // Listen for unread updates từ Socket.IO
    socketChatService.onUnreadUpdate(handleUnreadUpdate);

    // Cleanup khi unmount
    return () => {
      console.log('[MessagesPage] Cleaning up Socket.IO listeners');
      socketChatService.offReceiveMessage(handleReceiveMessage);
      socketChatService.offUnreadUpdate(handleUnreadUpdate);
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
      unreadCount: conv.unreadCount || 0,
      messages: [],
      updatedAt: conv.updatedAt || lastMsg?.createdAt || new Date().toISOString(), // Dùng để sort
    };

    console.log('[MessagesPage] Mapped conversation:', mapped);
    return mapped;
  };

  // Map API message to frontend format
  const mapMessage = (msg: ChatMessage): Message => ({
    id: msg._id,
    senderId: String(msg.sender._id || ''), // Đảm bảo là string
    senderName: msg.sender.name || msg.sender.email,
    content: msg.text,
    timestamp: msg.createdAt,
    isRead: msg.readBy?.length > 0,
  });

  // Helper function để sắp xếp conversations theo lastMessageTime (mới nhất lên trên)
  const sortConversationsByLastMessage = (convs: Conversation[]): Conversation[] => {
    return [...convs].sort((a, b) => {
      // Lấy timestamp để so sánh - ưu tiên updatedAt, sau đó dùng messages mới nhất, cuối cùng là lastMessageTime
      const getTimestamp = (conv: Conversation): number => {
        // 1. Ưu tiên updatedAt (ISO string) - chính xác nhất
        if (conv.updatedAt) {
          const time = new Date(conv.updatedAt).getTime();
          if (!isNaN(time)) return time;
        }
        
        // 2. Dùng timestamp từ message mới nhất (nếu có)
        if (conv.messages && conv.messages.length > 0) {
          const latestMessage = conv.messages[conv.messages.length - 1];
          const time = new Date(latestMessage.timestamp).getTime();
          if (!isNaN(time)) return time;
        }
        
        // 3. Parse từ lastMessageTime
        if (conv.lastMessageTime) {
          try {
            const date = new Date(conv.lastMessageTime);
            if (!isNaN(date.getTime())) {
              return date.getTime();
            }
            
            // Parse format "HH:mm:ss DD/MM/YYYY"
            const cleaned = conv.lastMessageTime.replace(',', '').trim();
            const parts = cleaned.split(' ');
            
            if (parts.length >= 2) {
              const timePart = parts[0]; // HH:mm:ss
              const datePart = parts.slice(1).join(' '); // DD/MM/YYYY
              
              const dateMatch = datePart.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
              if (dateMatch) {
                const [, day, month, year] = dateMatch;
                const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
                
                const timeMatch = timePart.match(/(\d{1,2}):(\d{1,2}):(\d{1,2})/);
                if (timeMatch) {
                  const [, hours, minutes, seconds] = timeMatch;
                  date.setHours(parseInt(hours), parseInt(minutes), parseInt(seconds));
                }
                
                return date.getTime();
              }
            }
          } catch (e) {
            console.warn('[MessagesPage] Error parsing timestamp:', conv.lastMessageTime, e);
          }
        }
        
        return 0; // Không có timestamp hợp lệ
      };
      
      const timeA = getTimestamp(a);
      const timeB = getTimestamp(b);
      
      // Sort giảm dần (mới nhất lên trên) - conversation có timestamp lớn hơn (mới hơn) sẽ lên đầu
      return timeB - timeA;
    });
  };

  // Helper function để loại bỏ duplicate messages dựa trên ID và content
  const deduplicateMessages = (messages: Message[]): Message[] => {
    const messagesMap = new Map<string, Message>();
    const seenContent = new Map<string, Message>(); // Để check duplicate theo content + timestamp
    
    messages.forEach(msg => {
      // Kiểm tra duplicate theo ID trước
      if (messagesMap.has(msg.id)) {
        console.log('[MessagesPage] ⚠️ Duplicate ID detected, skipping:', msg.id);
        return; // Bỏ qua message có ID trùng
      }
      
      // Kiểm tra duplicate theo content và timestamp (trong vòng 1 giây)
      const contentKey = `${msg.content}_${msg.senderId}`;
      const existingByContent = seenContent.get(contentKey);
      
      if (existingByContent) {
        const timeDiff = Math.abs(
          new Date(existingByContent.timestamp).getTime() - new Date(msg.timestamp).getTime()
        );
        
        // Nếu cùng content, cùng sender và timestamp gần nhau (< 1s), coi như duplicate
        if (timeDiff < 1000) {
          console.log('[MessagesPage] ⚠️ Duplicate content detected (same content + timestamp), keeping first:', msg.id);
          return; // Bỏ qua message duplicate
        }
      }
      
      // Message không duplicate, thêm vào map
      messagesMap.set(msg.id, msg);
      seenContent.set(contentKey, msg);
    });
    
    // Sort theo timestamp
    return Array.from(messagesMap.values()).sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
  };

  // Fetch conversations từ API khi activeTab thay đổi (chỉ khi user click vào tab)
  // QUAN TRỌNG: Luôn fetch CẢ HAI tabs để có đủ data cho unread count
  useEffect(() => {
    // Không fetch nếu chưa có tab nào được chọn
    if (!activeTab) {
      setConversations([]);
      setSelectedConversationId(null);
      setSelectedConversation(null);
      return;
    }

    const fetchConversations = async () => {
      try {
        setLoading(true);
        console.log(`[MessagesPage] Fetching conversations for tab: ${activeTab}`);
        
        // Tối ưu: Fetch tab active trước (hiển thị ngay), tab kia fetch sau (background)
        const activeTabData = await chatService.getConversations(activeTab);
        console.log(`[MessagesPage] Received ${activeTab} conversations:`, activeTabData);
        
        // Map và filter conversations cho tab active
        const activeTabMapped: Conversation[] = activeTabData
          .map(mapConversation)
          .filter((conv): conv is Conversation => conv !== null)
          .filter((conv) => conv.userType === activeTab);
        
        // Sắp xếp và hiển thị ngay tab active
        const sortedActive = sortConversationsByLastMessage(activeTabMapped);
        
        // Merge với conversations của tab kia (nếu có)
        setConversations((prev) => {
          const otherTabConversations = prev.filter((conv) => conv.userType !== activeTab);
          const merged = [...otherTabConversations, ...sortedActive];
          const sorted = sortConversationsByLastMessage(merged);
          return sorted;
        });
        
        // Fetch tab kia ở background (không block UI)
        const otherTab = activeTab === 'organizer' ? 'attendee' : 'organizer';
        chatService.getConversations(otherTab)
          .then((otherTabData) => {
            console.log(`[MessagesPage] Received ${otherTab} conversations (background):`, otherTabData);
            
            const otherTabMapped: Conversation[] = otherTabData
              .map(mapConversation)
              .filter((conv): conv is Conversation => conv !== null)
              .filter((conv) => conv.userType === otherTab);
            
            // Merge vào state
            setConversations((prev) => {
              const activeTabConversations = prev.filter((conv) => conv.userType === activeTab);
              const merged = [...activeTabConversations, ...otherTabMapped];
              const sorted = sortConversationsByLastMessage(merged);
              return sorted;
            });
          })
          .catch((error) => {
            console.error(`[MessagesPage] Error fetching ${otherTab} conversations:`, error);
          });
      } catch (error: any) {
        console.error('Error fetching conversations:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchConversations();
  }, [activeTab]);

  // Fetch messages khi select conversation - CHỈ khi selectedConversationId thay đổi
  useEffect(() => {
    if (!selectedConversationId) {
      setSelectedConversation(null);
      return;
    }

    const fetchMessages = async () => {
      try {
        console.log('[MessagesPage] 🔄 Fetching messages for conversation:', selectedConversationId);
        
        // Tối ưu: Fetch trực tiếp 50 messages mới nhất (page cuối cùng)
        // Giả sử backend trả về messages mới nhất ở page cuối cùng
        // Nếu không chắc, fetch page 1 với limit 50 (messages mới nhất thường ở cuối)
        
        const limit = 50;
        
        // Strategy: Fetch page 1 với limit 50 - backend thường sort mới nhất lên đầu hoặc cuối
        // Nếu backend sort cũ nhất lên đầu, ta cần fetch page cuối cùng
        // Để tối ưu, fetch page 1 trước với limit nhỏ để biết total, sau đó fetch page cuối
        
        // Tối ưu hơn: Fetch trực tiếp với limit 50, giả sử backend trả về messages mới nhất
        const response = await chatService.getMessages(selectedConversationId, 1, limit, true);
        let messages: Message[] = (response.data || []).map(mapMessage);
        
        // Nếu backend sort cũ nhất lên đầu, ta cần fetch page cuối cùng
        const total = response.pagination?.total || 0;
        const totalPages = response.pagination?.totalPages || 1;
        
        if (total > limit && totalPages > 1) {
          // Fetch page cuối cùng để lấy messages mới nhất
          const lastPageResponse = await chatService.getMessages(selectedConversationId, totalPages, limit, true);
          messages = (lastPageResponse.data || []).map(mapMessage);
        }
        
        // Sort theo timestamp (mới nhất ở cuối) - đảm bảo thứ tự đúng
        messages.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
        
        console.log('[MessagesPage] ✅ Fetched messages:', messages.length);
        if (messages.length > 0) {
          console.log('[MessagesPage] ✅ Oldest message:', new Date(messages[0].timestamp).toLocaleString('vi-VN'));
          console.log('[MessagesPage] ✅ Newest message:', new Date(messages[messages.length - 1].timestamp).toLocaleString('vi-VN'));
        }

        // Lấy conversation từ list hoặc từ selectedConversation hiện tại
        let conv = conversations.find((c) => c.id === selectedConversationId);
        if (!conv && selectedConversation && selectedConversation.id === selectedConversationId) {
          // Nếu không tìm thấy trong list nhưng có trong selectedConversation, dùng cái đó
          conv = selectedConversation;
        }
        
        if (!conv) {
          console.error('[MessagesPage] Conversation not found in list');
          return;
        }

        // QUAN TRỌNG: Khi fetch messages từ API, CHỈ dùng messages từ API
        // Không merge với existing messages từ Socket.IO để tránh duplicate
        // Chỉ giữ lại temp messages nếu chưa được thay thế bằng real message
        
        const existingMessages = selectedConversation?.messages || [];
        const existingTempMessages = existingMessages.filter(m => m.id.startsWith('temp_'));
        
        // Dùng Map để đảm bảo không duplicate
        const messagesMap = new Map<string, Message>();
        
        // Bước 1: Thêm TẤT CẢ messages từ API vào map (đây là source of truth)
        messages.forEach(msg => {
          messagesMap.set(msg.id, msg);
        });
        
        // Bước 2: Chỉ thêm temp messages nếu chưa có real message tương ứng trong API
        existingTempMessages.forEach(tempMsg => {
          // Kiểm tra xem đã có message tương ứng trong API messages chưa
          const hasRealMessage = messages.some(m => {
            // Kiểm tra theo content và timestamp (trong vòng 5 giây)
            const sameContent = m.content === tempMsg.content;
            const timeDiff = Math.abs(new Date(m.timestamp).getTime() - new Date(tempMsg.timestamp).getTime());
            return sameContent && timeDiff < 5000;
          });
          
          // Chỉ giữ temp message nếu chưa có real message tương ứng
          if (!hasRealMessage && !messagesMap.has(tempMsg.id)) {
            messagesMap.set(tempMsg.id, tempMsg);
          }
        });
        
        // Bước 3: Convert về array và deduplicate một lần nữa để chắc chắn
        const finalMessagesRaw = Array.from(messagesMap.values());
        const finalMessages = deduplicateMessages(finalMessagesRaw);

        const updatedConv: Conversation = {
          ...conv,
          messages: finalMessages,
        };
        console.log('[MessagesPage] Setting selectedConversation with messages:', {
          conversationId: updatedConv.id,
          messagesCount: updatedConv.messages.length,
          tempMessagesCount: existingTempMessages.length,
        });
        setSelectedConversation(updatedConv);

        // Mark conversation as read khi đã load messages
        try {
          await chatService.markAsRead(selectedConversationId);
          // Update unread count trong conversations list và sắp xếp lại
          setConversations((prev) => {
            const updated = prev.map((c) => (c.id === selectedConversationId ? { ...c, unreadCount: 0 } : c));
            return sortConversationsByLastMessage(updated);
          });
        } catch (error) {
          console.error('[MessagesPage] Error marking as read:', error);
        }
      } catch (error: any) {
        console.error('[MessagesPage] Error fetching messages:', error);
      }
    };

    fetchMessages();
    // CHỈ fetch khi selectedConversationId thay đổi, KHÔNG fetch khi conversations thay đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedConversationId]);

  const handleSelectConversation = (conversationId: string) => {
    console.log('[MessagesPage] Selecting conversation:', conversationId);
    setSelectedConversationId(conversationId);
    
    // Đảm bảo selectedConversation được set ngay lập tức từ conversations list
    const conv = conversations.find((c) => c.id === conversationId);
    if (conv) {
      console.log('[MessagesPage] Setting selectedConversation from list:', conv);
      setSelectedConversation({
        ...conv,
        messages: conv.messages || [],
      });
    } else {
      console.warn('[MessagesPage] Conversation not found in list when selecting:', conversationId);
    }
    
    // Reset unreadCount khi chọn conversation và sắp xếp lại
    setConversations((prev) => {
      const updated = prev.map((conv) => {
        if (conv.id === conversationId) {
          return { ...conv, unreadCount: 0 };
        }
        return conv;
      });
      return sortConversationsByLastMessage(updated);
    });
  };

  const handleSendMessage = async (content: string) => {
    if (!selectedConversationId || !currentUser) {
      console.error('[MessagesPage] ❌ Cannot send message: missing selectedConversationId or currentUser');
      return;
    }

    console.log('[MessagesPage] ===== ADMIN SENDING MESSAGE =====');
    console.log('[MessagesPage] Content:', content);
    console.log('[MessagesPage] Conversation ID:', selectedConversationId);
    console.log('[MessagesPage] Current selectedConversation:', selectedConversation);
    console.log('[MessagesPage] Current conversations list:', conversations.length);

    // Đảm bảo selectedConversation tồn tại - nếu không có thì tìm từ list
    let conversationToUse = selectedConversation;
    if (!conversationToUse) {
      console.warn('[MessagesPage] ⚠️ No selectedConversation! Finding from list...');
      const conv = conversations.find((c) => c.id === selectedConversationId);
      if (!conv) {
        console.error('[MessagesPage] ❌ Conversation not found! Cannot send message.');
        return;
      }
      // Set conversation ngay và tiếp tục với conversation này
      conversationToUse = { ...conv, messages: conv.messages || [] };
      setSelectedConversation(conversationToUse);
    }

    // Optimistic update: thêm message vào UI ngay lập tức (không đợi server)
    const tempMessage: Message = {
      id: `temp_${Date.now()}`,
      senderId: String(currentUser.id || 'admin'),
      senderName: currentUser.name || currentUser.email || 'Admin',
      content: content,
      timestamp: new Date().toISOString(),
      isRead: false,
    };

    console.log('[MessagesPage] Created temp message:', tempMessage);

    // Update UI ngay lập tức - BẮT BUỘC phải update selectedConversation
    // Sử dụng conversationToUse để đảm bảo luôn có conversation
    setSelectedConversation((prev) => {
      const currentConv = prev || conversationToUse;
      if (!currentConv || currentConv.id !== selectedConversationId) {
        console.error('[MessagesPage] ❌ Conversation mismatch or null!');
        return prev || conversationToUse;
      }
      
      const updatedMessages = [...(currentConv.messages || []), tempMessage].sort(
        (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      );
      
      console.log('[MessagesPage] ✅ UPDATED selectedConversation with temp message');
      console.log('[MessagesPage] Previous messages count:', currentConv.messages?.length || 0);
      console.log('[MessagesPage] New messages count:', updatedMessages.length);
      console.log('[MessagesPage] Temp message content:', tempMessage.content);
      
      const updated: Conversation = {
        ...currentConv,
        messages: updatedMessages,
        lastMessage: content,
        lastMessageTime: new Date().toLocaleString('vi-VN'),
      };
      
      return updated;
    });

    // Update conversation list ngay với lastMessage mới và sắp xếp lại
    setConversations((prev) => {
      const updated = prev.map((conv) =>
        conv.id === selectedConversationId
          ? {
              ...conv,
              lastMessage: content,
              lastMessageTime: new Date().toLocaleString('vi-VN'),
              updatedAt: new Date().toISOString(), // Cập nhật updatedAt để sort
            }
          : conv
      );
      // Sắp xếp lại để conversation mới nhất lên trên
      return sortConversationsByLastMessage(updated);
    });

    // Gửi qua Socket.IO ngay lập tức (không block UI)
    socketChatService.sendMessage(selectedConversationId, content)
      .then((savedMessage) => {
        console.log('[MessagesPage] Message sent successfully via Socket.IO:', savedMessage);

        const realMessage: Message = {
          id: savedMessage._id,
          senderId: String(savedMessage.sender._id || ''), // Đảm bảo là string
          senderName: savedMessage.sender.name || savedMessage.sender.email,
          content: savedMessage.text,
          timestamp: savedMessage.createdAt,
          isRead: savedMessage.readBy?.length > 0,
        };

        // Thay thế temp message bằng message thật từ server
        setSelectedConversation((prev) => {
          if (!prev) {
            console.error('[MessagesPage] No selectedConversation when replacing temp message');
            return prev;
          }
          
          // Loại bỏ temp message và đảm bảo không có duplicate
          const filtered = prev.messages.filter((m) => 
            m.id !== tempMessage.id && m.id !== realMessage.id
          );
          
          // Thêm real message và sort lại theo timestamp (mới nhất ở dưới)
          const updatedMessages = [...filtered, realMessage].sort(
            (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
          );
          
          console.log('[MessagesPage] Replaced temp with real message, total messages:', updatedMessages.length);
          
          return {
            ...prev,
            messages: updatedMessages,
            lastMessage: realMessage.content,
            lastMessageTime: new Date(realMessage.timestamp).toLocaleString('vi-VN'),
          };
        });

        // Update conversation list với lastMessage mới từ server và sắp xếp lại
        setConversations((prev) => {
          const updated = prev.map((conv) =>
            conv.id === selectedConversationId
              ? {
                  ...conv,
                  lastMessage: realMessage.content,
                  lastMessageTime: new Date(realMessage.timestamp).toLocaleString('vi-VN'),
                  updatedAt: realMessage.timestamp, // Cập nhật updatedAt để sort đúng
                }
              : conv
          );
          return sortConversationsByLastMessage(updated);
        });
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
        
        // Fallback: thử gửi qua API nếu Socket.IO thất bại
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

  // Filter conversations by active tab (chỉ filter nếu có activeTab)
  const filteredConversations = activeTab 
    ? conversations.filter((conv) => conv.userType === activeTab)
    : [];

  // Tính toán unread count cho mỗi tab
  const organizerUnreadCount = conversations
    .filter((conv) => conv.userType === 'organizer')
    .reduce((total, conv) => total + (conv.unreadCount || 0), 0);
  
  const attendeeUnreadCount = conversations
    .filter((conv) => conv.userType === 'attendee')
    .reduce((total, conv) => total + (conv.unreadCount || 0), 0);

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
              setSelectedConversation(null);
            }}
          >
            Ban Tổ Chức
            {organizerUnreadCount > 0 && (
              <span className="tab-badge">{organizerUnreadCount > 99 ? '99+' : organizerUnreadCount}</span>
            )}
          </button>
          <button
            className={`tab-button ${activeTab === 'attendee' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('attendee');
              setSelectedConversationId(null);
              setSelectedConversation(null);
            }}
          >
            Người Tham Dự
            {attendeeUnreadCount > 0 && (
              <span className="tab-badge">{attendeeUnreadCount > 99 ? '99+' : attendeeUnreadCount}</span>
            )}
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
              {/* Conversation List - chỉ hiển thị khi có activeTab */}
              {activeTab && (
                <div className={`conversation-list-container ${selectedConversationId ? 'hidden' : ''}`}>
                  <ConversationList
                    conversations={filteredConversations}
                    onSelectConversation={handleSelectConversation}
                    activeTab={activeTab}
                  />
                </div>
              )}

              {/* Conversation View - Đảm bảo luôn render khi có selectedConversationId */}
              {selectedConversationId && (
                selectedConversation ? (
                  <div className="conversation-view-container">
                    <ConversationView
                      conversation={selectedConversation}
                      onSendMessage={handleSendMessage}
                      onBack={() => {
                        setSelectedConversationId(null);
                        setSelectedConversation(null);
                      }}
                      currentUserId={String(currentUser?.id || '')}
                    />
                  </div>
                ) : (
                  <div className="loading-state">
                    <p>Đang tải cuộc trò chuyện...</p>
                  </div>
                )
              )}

              {/* Empty State - chỉ hiển thị khi không có conversations và không đang loading */}
              {!selectedConversationId && filteredConversations.length === 0 && !loading && (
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
