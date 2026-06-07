import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import inboxService from '@/services/api/inboxService';
import { inboxSocket } from '@/services/inboxSocket.service';
import { useUser } from '@/store/authStore';
import { Alert, ChatMessage, Conversation, OrderUpdate } from '@/types/inbox.types';

export type InboxTab = 'messages' | 'orders' | 'alerts';

const sortConversations = (items: Conversation[]) =>
  [...items].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return new Date(b.lastMessageTime).getTime() - new Date(a.lastMessageTime).getTime();
  });

const sortOrders = (items: OrderUpdate[]) =>
  [...items].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

const sortAlerts = (items: Alert[]) =>
  [...items].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

export const useInbox = () => {
  const user = useUser();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [orderUpdates, setOrderUpdates] = useState<OrderUpdate[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [activeTab, setActiveTab] = useState<InboxTab>('messages');
  const [searchQuery, setSearchQuery] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const typingTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const refreshInbox = useCallback(async () => {
    try {
      setError(null);
      const summary = await inboxService.getSummary();
      setConversations(sortConversations(summary.conversations));
      setOrderUpdates(sortOrders(summary.orderUpdates));
      setAlerts(sortAlerts(summary.alerts));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load inbox.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const setup = async () => {
      await inboxSocket.connect();
      if (!mounted) return;
      setIsConnected(inboxSocket.isConnected);
      await refreshInbox();
    };

    setup();

    const offConnection = inboxSocket.on('connection_status', (status: unknown) => {
      setIsConnected(Boolean(status));
    });
    const offMessage = inboxSocket.on('new_message', (payload: unknown) => {
      const message = payload as ChatMessage;
      setConversations((prev) => {
        const existing = prev.some((conversation) => conversation.id === message.conversationId);
        if (!existing) {
          refreshInbox();
          return prev;
        }

        return sortConversations(
          prev.map((conversation) =>
            conversation.id === message.conversationId
              ? {
                  ...conversation,
                  lastMessage: message.content,
                  lastMessageTime: message.timestamp,
                  lastMessageStatus: message.status,
                  lastSenderId: message.senderId,
                  unreadCount:
                    message.senderId && message.senderId !== user?.id
                      ? conversation.unreadCount + 1
                      : conversation.unreadCount,
                  isTyping: false,
                }
              : conversation
          )
        );
      });
    });
    const offTypingStart = inboxSocket.on('typing_start', (payload: unknown) => {
      const { conversationId } = payload as { conversationId: string };
      setConversations((prev) =>
        prev.map((item) => (item.id === conversationId ? { ...item, isTyping: true } : item))
      );

      const existing = typingTimers.current.get(conversationId);
      if (existing) clearTimeout(existing);
      const timer = setTimeout(() => {
        setConversations((prev) =>
          prev.map((item) => (item.id === conversationId ? { ...item, isTyping: false } : item))
        );
      }, 2500);
      typingTimers.current.set(conversationId, timer);
    });
    const offTypingStop = inboxSocket.on('typing_stop', (payload: unknown) => {
      const { conversationId } = payload as { conversationId: string };
      const existing = typingTimers.current.get(conversationId);
      if (existing) clearTimeout(existing);
      setConversations((prev) =>
        prev.map((item) => (item.id === conversationId ? { ...item, isTyping: false } : item))
      );
    });
    const offOrderUpdate = inboxSocket.on('order_update', (payload: unknown) => {
      const update = payload as OrderUpdate;
      setOrderUpdates((prev) => {
        const existing = prev.findIndex((item) => item.orderId === update.orderId);
        if (existing >= 0) {
          const next = [...prev];
          next[existing] = { ...update, unread: true };
          return sortOrders(next);
        }
        return sortOrders([{ ...update, unread: true }, ...prev]);
      });
    });
    const offAlert = inboxSocket.on('new_alert', (payload: unknown) => {
      const alert = payload as Alert;
      setAlerts((prev) => sortAlerts([{ ...alert, read: false }, ...prev]));
    });

    return () => {
      mounted = false;
      offConnection();
      offMessage();
      offTypingStart();
      offTypingStop();
      offOrderUpdate();
      offAlert();
      typingTimers.current.forEach(clearTimeout);
    };
  }, [refreshInbox, user?.id]);

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    const term = searchQuery.trim().toLowerCase();
    return conversations.filter(
      (item) =>
        item.sellerName.toLowerCase().includes(term) ||
        item.lastMessage.toLowerCase().includes(term)
    );
  }, [conversations, searchQuery]);

  const unreadMessages = useMemo(
    () => conversations.reduce((total, item) => total + item.unreadCount, 0),
    [conversations]
  );
  const unreadOrders = useMemo(
    () => orderUpdates.filter((item) => item.unread).length,
    [orderUpdates]
  );
  const unreadAlerts = useMemo(
    () => alerts.filter((item) => !item.read).length,
    [alerts]
  );
  const totalUnread = unreadMessages + unreadOrders + unreadAlerts;

  const markConversationRead = useCallback(async (conversationId: string) => {
    setConversations((prev) =>
      prev.map((item) => (item.id === conversationId ? { ...item, unreadCount: 0 } : item))
    );
    inboxSocket.markRead(conversationId);
    await inboxService.markConversationRead(conversationId).catch(() => null);
  }, []);

  const markOrderRead = useCallback(async (orderId: string) => {
    setOrderUpdates((prev) =>
      prev.map((item) => (item.orderId === orderId ? { ...item, unread: false } : item))
    );
    inboxSocket.markOrderRead(orderId);
    await inboxService.markOrderRead(orderId).catch(() => null);
  }, []);

  const dismissAlert = useCallback(async (alertId: string) => {
    setAlerts((prev) => prev.map((item) => (item.id === alertId ? { ...item, read: true } : item)));
    inboxSocket.markAlertRead(alertId);
    await inboxService.markAlertRead(alertId).catch(() => null);
  }, []);

  const clearAllAlerts = useCallback(async () => {
    const snapshot = alerts;
    setAlerts([]);
    try {
      await inboxService.clearAlerts();
    } catch {
      setAlerts(snapshot);
    }
  }, [alerts]);

  return {
    filteredConversations,
    orderUpdates,
    alerts,
    activeTab,
    searchQuery,
    isConnected,
    isLoading,
    error,
    unreadMessages,
    unreadOrders,
    unreadAlerts,
    totalUnread,
    setActiveTab,
    setSearchQuery,
    markConversationRead,
    markOrderRead,
    dismissAlert,
    clearAllAlerts,
    refreshInbox,
  };
};
