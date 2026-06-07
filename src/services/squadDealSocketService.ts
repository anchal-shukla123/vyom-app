import { io, Socket } from 'socket.io-client';
import { API_BASE_URL, STORAGE_KEYS } from '@/constants';
import { appStorage } from '@/lib/storage';
import type { SquadDeal } from '@/types/squadDeal.types';

const SOCKET_URL = API_BASE_URL.replace(/\/api\/v1$/, '');

type SquadDealEvent =
  | 'dealCreated'
  | 'dealUpdated'
  | 'dealJoined'
  | 'dealCompleted'
  | 'dealExpired'
  | 'participantJoined'
  | 'countdownUpdated';

class SquadDealSocketService {
  private socket: Socket | null = null;

  async connect() {
    if (this.socket?.connected) return;
    const token = await appStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    this.socket = io(`${SOCKET_URL}/squad-deals`, {
      transports: ['websocket', 'polling'],
      auth: { token },
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 8,
      reconnectionDelay: 1000,
    });
  }

  joinDealRoom(dealId: string) {
    this.socket?.emit('joinDealRoom', { dealId });
  }

  leaveDealRoom(dealId: string) {
    this.socket?.emit('leaveDealRoom', { dealId });
  }

  onDealEvent(event: SquadDealEvent, callback: (deal: SquadDeal) => void) {
    this.socket?.on(event, callback);
  }

  removeAllListeners() {
    this.socket?.removeAllListeners();
  }

  disconnect() {
    this.socket?.disconnect();
    this.socket = null;
  }
}

export const squadDealSocket = new SquadDealSocketService();
