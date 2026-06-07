import { io, Socket } from 'socket.io-client';
import { API_BASE_URL, STORAGE_KEYS } from '@/constants';
import { appStorage } from '@/lib/storage';
import {
  Alert,
  ChatMessage,
  MessageStatus,
  OnlineStatus,
  OrderUpdate,
  Reaction,
  ReactionEmoji,
} from '@/types/inbox.types';

const SOCKET_URL = API_BASE_URL.replace(/\/api\/v1$/, '');
type EventCallback = (...args: unknown[]) => void;

class InboxSocketService {
  private socket: Socket | null = null;
  private listeners = new Map<string, Set<EventCallback>>();

  async connect(): Promise<void> {
    if (this.socket?.connected) return;
    if (this.socket && !this.socket.connected) {
      this.socket.connect();
      return;
    }

    const token = await appStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    this.socket = io(`${SOCKET_URL}/inbox`, {
      auth: { token },
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 8,
      reconnectionDelay: 1000,
    });

    this.setupBaseListeners();
  }

  private setupBaseListeners(): void {
    if (!this.socket) return;

    this.socket.on('connect', () => this.emit('connection_status', true));
    this.socket.on('disconnect', () => this.emit('connection_status', false));
    this.socket.on('connect_error', (error) => {
      this.emit('connection_status', false);
      this.emit('connection_error', error.message);
    });
    this.socket.on('new_message', (msg: ChatMessage) => this.emit('new_message', msg));
    this.socket.on('message_status_update', (payload: { messageId: string; status: MessageStatus }) =>
      this.emit('message_status_update', payload)
    );
    this.socket.on('typing_start', (payload: { conversationId: string; userId: string }) =>
      this.emit('typing_start', payload)
    );
    this.socket.on('typing_stop', (payload: { conversationId: string; userId: string }) =>
      this.emit('typing_stop', payload)
    );
    this.socket.on('user_status_change', (payload: { userId: string; status: OnlineStatus }) =>
      this.emit('user_status_change', payload)
    );
    this.socket.on('order_update', (payload: OrderUpdate) => this.emit('order_update', payload));
    this.socket.on('new_alert', (payload: Alert) => this.emit('new_alert', payload));
    this.socket.on('reaction_added', (payload: { messageId: string; reaction: Reaction; userId: string }) =>
      this.emit('reaction_added', payload)
    );
  }

  joinConversation(conversationId: string): void {
    this.socket?.emit('join_conversation', conversationId);
  }

  leaveConversation(conversationId: string): void {
    this.socket?.emit('leave_conversation', conversationId);
  }

  sendMessage(conversationId: string, content: string, tempId: string): void {
    this.socket?.emit('send_message', { conversationId, content, tempId });
  }

  markRead(conversationId: string): void {
    this.socket?.emit('mark_read', conversationId);
  }

  markOrderRead(orderId: string): void {
    this.socket?.emit('mark_order_read', orderId);
  }

  markAlertRead(alertId: string): void {
    this.socket?.emit('mark_alert_read', alertId);
  }

  sendTyping(conversationId: string, isTyping: boolean): void {
    this.socket?.emit('typing', { conversationId, isTyping });
  }

  addReaction(messageId: string, emoji: ReactionEmoji): void {
    this.socket?.emit('add_reaction', { messageId, emoji });
  }

  on(event: string, callback: EventCallback): () => void {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)?.add(callback);
    return () => this.off(event, callback);
  }

  off(event: string, callback: EventCallback): void {
    this.listeners.get(event)?.delete(callback);
  }

  private emit(event: string, ...args: unknown[]): void {
    this.listeners.get(event)?.forEach((callback) => callback(...args));
  }

  get isConnected(): boolean {
    return this.socket?.connected ?? false;
  }
}

export const inboxSocket = new InboxSocketService();
