import { io, Socket } from 'socket.io-client';
import { API_BASE_URL, STORAGE_KEYS } from '@/constants';
import { appStorage } from '@/lib/storage';
import {
  LivestreamMessage,
  LivestreamProduct,
  LivestreamReactionType,
  QAQuestion,
} from '@/types/livestream.types';

const SOCKET_URL = API_BASE_URL.replace(/\/api\/v1$/, '');

type ConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

class LivestreamSocketService {
  private socket: Socket | null = null;
  private sessionId: string | null = null;

  async connect(): Promise<void> {
    if (this.socket?.connected) return;

    const token = await appStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    this.socket = io(`${SOCKET_URL}/livestream`, {
      transports: ['websocket', 'polling'],
      auth: { token },
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 8,
      reconnectionDelay: 1000,
    });
  }

  joinSession(sessionId: string): void {
    this.sessionId = sessionId;
    this.socket?.emit('join-session', { sessionId });
  }

  leaveSession(): void {
    this.socket?.emit('leave-session');
    this.sessionId = null;
  }

  sendMessage(text: string, type: 'chat' | 'question' = 'chat'): void {
    if (!this.sessionId) return;
    this.socket?.emit('send-message', { sessionId: this.sessionId, text, type });
  }

  sendReaction(type: LivestreamReactionType): void {
    if (!this.sessionId) return;
    this.socket?.emit('send-reaction', { sessionId: this.sessionId, type });
  }

  pinMessage(messageId: string): void {
    if (!this.sessionId) return;
    this.socket?.emit('pin-message', { sessionId: this.sessionId, messageId });
  }

  pinProduct(productId: string): void {
    if (!this.sessionId) return;
    this.socket?.emit('pin-product', { sessionId: this.sessionId, productId });
  }

  toggleQAMode(enabled: boolean): void {
    if (!this.sessionId) return;
    this.socket?.emit('toggle-qa', { sessionId: this.sessionId, enabled });
  }

  answerQuestion(questionId: string): void {
    if (!this.sessionId) return;
    this.socket?.emit('answer-question', { sessionId: this.sessionId, questionId });
  }

  onViewerCount(cb: (count: number) => void): void {
    this.socket?.on('viewer-count', ({ count }) => cb(Number(count ?? 0)));
  }

  onNewMessage(cb: (message: LivestreamMessage) => void): void {
    this.socket?.on('new-message', cb);
  }

  onReactionUpdate(cb: (type: LivestreamReactionType, count: number, reactions?: Record<LivestreamReactionType, number>) => void): void {
    this.socket?.on('reaction-update', ({ type, count, reactions }) => cb(type, count, reactions));
  }

  onMessagePinned(cb: (message: LivestreamMessage) => void): void {
    this.socket?.on('message-pinned', cb);
  }

  onProductPinned(cb: (product: LivestreamProduct) => void): void {
    this.socket?.on('product-pinned', cb);
  }

  onQAToggled(cb: (enabled: boolean) => void): void {
    this.socket?.on('qa-toggled', ({ enabled }) => cb(Boolean(enabled)));
  }

  onSessionEnded(cb: () => void): void {
    this.socket?.on('session-ended', cb);
  }

  onNewQuestion(cb: (question: QAQuestion) => void): void {
    this.socket?.on('new-question', cb);
  }

  onConnectionStateChange(cb: (state: ConnectionState) => void): void {
    cb(this.socket?.connected ? 'connected' : 'connecting');
    this.socket?.on('connect', () => cb('connected'));
    this.socket?.io.on('reconnect_attempt', () => cb('reconnecting'));
    this.socket?.on('disconnect', () => cb('disconnected'));
    this.socket?.on('connect_error', () => cb('disconnected'));
  }

  removeAllListeners(): void {
    this.socket?.removeAllListeners();
    this.socket?.io.removeAllListeners();
  }

  disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
    this.sessionId = null;
  }

  get isConnected(): boolean {
    return this.socket?.connected ?? false;
  }
}

export const livestreamSocket = new LivestreamSocketService();
