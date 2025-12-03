// Type declarations for socket.io-client
// This file ensures TypeScript can properly resolve the socket.io-client module

declare module 'socket.io-client' {
  export interface Socket {
    id: string;
    connected: boolean;
    disconnected: boolean;
    
    connect(): Socket;
    disconnect(): Socket;
    close(): Socket;
    
    emit(event: string, ...args: any[]): Socket;
    emit(event: string, data: any, ack?: (response: any) => void): Socket;
    
    on(event: string, callback: (...args: any[]) => void): Socket;
    once(event: string, callback: (...args: any[]) => void): Socket;
    off(event?: string, callback?: (...args: any[]) => void): Socket;
    
    removeListener(event: string, callback?: (...args: any[]) => void): Socket;
    removeAllListeners(event?: string): Socket;
  }

  export interface ManagerOptions {
    [key: string]: any;
  }

  export interface SocketOptions {
    [key: string]: any;
  }

  export function io(uri?: string, opts?: Partial<ManagerOptions & SocketOptions>): Socket;
  
  export default io;
}

