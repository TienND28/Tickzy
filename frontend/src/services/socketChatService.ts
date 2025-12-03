import { io, Socket } from 'socket.io-client';
import { API_BASE_URL } from '../configs/api.config';
import { ChatMessage } from './chatService';

export interface SocketMessage extends ChatMessage {
  conversationId: string;
}

class SocketChatService {
  private socket: Socket | null = null;
  private isConnected: boolean = false;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private messageCallbacks: Set<(message: SocketMessage) => void> = new Set();
  private listenerSetup: boolean = false;

  /**
   * Set cookie từ localStorage token
   * Backend socket chỉ check cookie jwt=...
   */
  private setJwtCookie(token: string): void {
    // Set cookie jwt=token để backend socket có thể đọc được
    // Cookie sẽ tự động được gửi với withCredentials: true
    // Thêm domain nếu cần (không set domain để cookie hoạt động trên mọi subdomain)
    const domain = window.location.hostname.includes('localhost') ? '' : `domain=${window.location.hostname};`;
    const cookieString = `jwt=${token}; path=/; ${domain}SameSite=Lax; ${window.location.protocol === 'https:' ? 'Secure;' : ''}`;
    document.cookie = cookieString;
    console.log('[SocketChatService] Set jwt cookie for Socket.IO authentication');
    
    // Verify cookie đã được set
    const cookies = document.cookie.split(';');
    const jwtCookie = cookies.find(c => c.trim().startsWith('jwt='));
    if (jwtCookie) {
      console.log('[SocketChatService] JWT cookie verified:', jwtCookie.substring(0, 20) + '...');
    } else {
      console.warn('[SocketChatService] WARNING: JWT cookie not found after setting!');
    }
  }

  connect(): void {
    if (this.socket?.connected) {
      console.log('[SocketChatService] Already connected');
      return;
    }

    const token = localStorage.getItem('auth_token');
    if (!token) {
      console.error('[SocketChatService] No auth token found');
      return;
    }

    // ✅ QUAN TRỌNG: Set cookie jwt từ localStorage token
    // Backend socket chỉ check cookie jwt=..., không check Authorization header
    this.setJwtCookie(token);

    console.log('[SocketChatService] Connecting to Socket.IO server...');

    // Kết nối với backend Socket.IO - Tối ưu để kết nối nhanh nhất
    // Backend chỉ check cookie jwt=..., vớiCredentials: true sẽ gửi cookie tự động
    this.socket = io(API_BASE_URL, {
      transports: ['websocket'], // Ưu tiên websocket (nhanh hơn polling)
      upgrade: true,
      rememberUpgrade: true, // Nhớ transport đã dùng
      withCredentials: true, // Quan trọng: gửi cookies (bao gồm jwt cookie)
      reconnection: true,
      reconnectionDelay: 1000, // Reconnect nhanh hơn
      reconnectionDelayMax: 5000,
      timeout: 20000, // Timeout connection
      forceNew: false, // Tái sử dụng connection nếu có
    });

    // Event handlers
    this.socket.on('connect', () => {
      console.log('[SocketChatService] ✅ Connected to server');
      this.isConnected = true;
      this.reconnectAttempts = 0;
      
      // Setup message listener ngay khi connect nếu có callbacks
      if (this.messageCallbacks.size > 0 && !this.listenerSetup) {
        console.log('[SocketChatService] Setting up message listener after connect...');
        this.setupMessageListener();
      }
    });

    this.socket.on('disconnect', (reason: string) => {
      console.log('[SocketChatService] Disconnected:', reason);
      this.isConnected = false;
      // Reset listener setup để có thể setup lại khi reconnect
      this.listenerSetup = false;
    });

    this.socket.on('connect_error', (error: any) => {
      console.error('[SocketChatService] Connection error:', error);
      
      // Nếu là lỗi "User not found", có thể do token không đúng hoặc backend chưa verify được
      if (error.message?.includes('User not found') || error.message?.includes('Token not provided') || error.message?.includes('Unauthorized')) {
        console.error('[SocketChatService] Authentication failed:', error.message);
        
        // Chỉ retry nếu chưa quá số lần tối đa
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
          // Thử set lại cookie và reconnect
          const token = localStorage.getItem('auth_token');
          if (token) {
            console.log('[SocketChatService] Retrying with fresh cookie...');
            this.setJwtCookie(token);
            
            // Chỉ reconnect nếu socket chưa connected
            if (!this.isConnected && this.socket) {
              // Socket.IO sẽ tự động reconnect, không cần disconnect thủ công
              // Chỉ cần đảm bảo cookie được set đúng
            }
          }
        } else {
          console.error('[SocketChatService] Max reconnect attempts reached, stopping retry');
        }
      }
      
      this.reconnectAttempts++;
    });

    this.socket.on('error', (error: Error) => {
      console.error('[SocketChatService] Socket error:', error);
    });
  }

  disconnect(): void {
    if (this.socket) {
      console.log('[SocketChatService] Disconnecting...');
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.listenerSetup = false;
      this.messageCallbacks.clear();
    }
  }

  /**
   * Gửi tin nhắn qua Socket.IO - Tối ưu để gửi nhanh nhất có thể
   */
  async sendMessage(
    conversationId: string,
    text: string
  ): Promise<SocketMessage> {
    return new Promise((resolve, reject) => {
      // Đảm bảo socket đã connect
      if (!this.socket) {
        console.log('[SocketChatService] Socket not initialized, connecting...');
        this.connect();
      }

      // Đợi socket connect nếu chưa connected (giảm timeout xuống 2s)
      if (!this.isConnected || !this.socket || !this.socket.connected) {
        console.log('[SocketChatService] Waiting for socket connection...');
        const connectTimeout = setTimeout(() => {
          reject(new Error('Socket connection timeout'));
        }, 2000); // Giảm từ 5s xuống 2s

        if (this.socket) {
          this.socket.once('connect', () => {
            clearTimeout(connectTimeout);
            this.sendMessageInternal(conversationId, text, resolve, reject);
          });
        } else {
          clearTimeout(connectTimeout);
          reject(new Error('Socket not initialized'));
        }

        return;
      }

      // Socket đã connected, gửi ngay lập tức
      this.sendMessageInternal(conversationId, text, resolve, reject);
    });
  }

  private sendMessageInternal(
    conversationId: string,
    text: string,
    resolve: (value: SocketMessage) => void,
    reject: (reason?: any) => void
  ): void {
    if (!this.socket) {
      reject(new Error('Socket not initialized'));
      return;
    }

    console.log('[SocketChatService] Sending message immediately:', { conversationId, text });

    // Gửi ngay lập tức, không đợi
    this.socket.emit(
      'send_message',
      { conversationId, text },
      (response: any) => {
        if (response?.status === 'ok' && response?.message) {
          console.log('[SocketChatService] Message sent successfully:', response.message);
          resolve(response.message as SocketMessage);
        } else {
          const errorMsg = response?.message || 'Failed to send message';
          console.error('[SocketChatService] Send message error:', errorMsg);
          reject(new Error(errorMsg));
        }
      }
    );

    // Timeout để tránh đợi quá lâu (3s)
    setTimeout(() => {
      // Nếu chưa resolve/reject, có thể message đã được gửi nhưng chưa nhận response
      // Không reject ở đây vì message có thể đã được gửi thành công
    }, 3000);
  }

  /**
   * Join conversation room
   */
  joinRoom(conversationId: string): void {
    if (!this.socket || !this.isConnected) {
      console.warn('[SocketChatService] Socket not connected, cannot join room');
      return;
    }

    console.log(`[SocketChatService] Joining room: conversation:${conversationId}`);
    this.socket.emit('join-room', conversationId);
  }

  /**
   * Leave conversation room
   * Note: Client-side socket doesn't have leave() method, but server will handle it on disconnect
   */
  leaveRoom(conversationId: string): void {
    if (!this.socket || !this.isConnected) {
      return;
    }

    console.log(`[SocketChatService] Note: Client will leave room on disconnect`);
    // Client-side socket doesn't have leave() method
    // Server will automatically remove socket from rooms on disconnect
  }

  /**
   * Setup listener một lần duy nhất
   */
  private setupMessageListener(): void {
    if (!this.socket) {
      console.warn('[SocketChatService] Cannot setup listener: socket not initialized');
      return;
    }

    // Chỉ setup một lần
    if (this.listenerSetup) {
      console.log('[SocketChatService] Listener already setup');
      return;
    }

    this.listenerSetup = true;
    
    // Lắng nghe message:new event (từ conversation room)
    this.socket.on('message:new', (message: SocketMessage) => {
      console.log('[SocketChatService] ✅ Received message:new:', message);
      this.messageCallbacks.forEach(cb => {
        try {
          cb(message);
        } catch (error) {
          console.error('[SocketChatService] Error in message callback:', error);
        }
      });
    });

    // Backward compatibility: vẫn lắng nghe receive_message (từ user room)
    this.socket.on('receive_message', (message: SocketMessage) => {
      console.log('[SocketChatService] ✅ Received receive_message:', message);
      this.messageCallbacks.forEach(cb => {
        try {
          cb(message);
        } catch (error) {
          console.error('[SocketChatService] Error in message callback:', error);
        }
      });
    });
    
    console.log('[SocketChatService] ✅ Message listeners (message:new + receive_message) setup successfully');
  }

  /**
   * Lắng nghe tin nhắn mới (message:new event)
   */
  onMessageNew(callback: (message: SocketMessage) => void): void {
    console.log('[SocketChatService] Registering message callback');
    
    // Thêm callback vào set
    this.messageCallbacks.add(callback);
    console.log('[SocketChatService] Total callbacks:', this.messageCallbacks.size);

    // Đảm bảo socket đã connect
    if (!this.socket) {
      console.warn('[SocketChatService] Socket not initialized, connecting...');
      this.connect();
    }

    // Setup listener ngay nếu socket đã connect
    if (this.socket?.connected) {
      this.setupMessageListener();
    } else {
      // Đợi socket connect rồi setup
      if (this.socket) {
        this.socket.once('connect', () => {
          console.log('[SocketChatService] Socket connected, setting up message listeners...');
          this.setupMessageListener();
        });
      }
    }
  }

  /**
   * Lắng nghe tin nhắn mới (backward compatibility)
   * Chỉ là alias của onMessageNew để tránh duplicate
   */
  onReceiveMessage(callback: (message: SocketMessage) => void): void {
    this.onMessageNew(callback);
  }

  /**
   * Bỏ lắng nghe tin nhắn mới
   */
  offReceiveMessage(callback?: (message: SocketMessage) => void): void {
    if (callback) {
      // Remove specific callback
      const removed = this.messageCallbacks.delete(callback);
      console.log('[SocketChatService] Removed callback:', removed, 'Remaining:', this.messageCallbacks.size);
    } else {
      // Remove all callbacks
      this.messageCallbacks.clear();
      console.log('[SocketChatService] Removed all callbacks');
    }
    
    // KHÔNG remove listener vì có thể có callbacks khác đang dùng
    // Listener sẽ tự động cleanup khi socket disconnect
  }

  /**
   * Gửi typing indicator
   */
  sendTyping(conversationId: string): void {
    if (!this.socket || !this.isConnected) return;

    this.socket.emit('typing', { conversationId });
  }

  /**
   * Lắng nghe typing indicator
   */
  onTyping(callback: (data: { conversationId: string; userId: string }) => void): void {
    if (!this.socket) return;

    this.socket.on('typing', callback);
  }

  /**
   * Bỏ lắng nghe typing indicator
   */
  offTyping(): void {
    if (this.socket) {
      this.socket.off('typing');
    }
  }

  /**
   * Kiểm tra socket đã connect chưa
   */
  isSocketConnected(): boolean {
    return this.isConnected && this.socket?.connected === true;
  }

  /**
   * Lắng nghe unread count updates
   */
  onUnreadUpdate(callback: (data: { conversationId: string; unreadCount: number }) => void): void {
    if (!this.socket) {
      console.warn('[SocketChatService] Socket not initialized for unread updates');
      return;
    }

    this.socket.on('unread:update', callback);
    console.log('[SocketChatService] Registered unread:update listener');
  }

  /**
   * Bỏ lắng nghe unread count updates
   */
  offUnreadUpdate(callback?: (data: { conversationId: string; unreadCount: number }) => void): void {
    if (!this.socket) return;

    if (callback) {
      this.socket.off('unread:update', callback);
    } else {
      this.socket.off('unread:update');
    }
    console.log('[SocketChatService] Removed unread:update listener');
  }
}

// Export singleton instance
export const socketChatService = new SocketChatService();

