import api from '@/services/api/axiosInstance';
import { ChatMessage, Conversation, InboxSummary } from '@/types/inbox.types';

const inboxService = {
  async getSummary(): Promise<InboxSummary> {
    const response = await api.get('/inbox');
    return response.data.data as InboxSummary;
  },

  async getMessages(conversationId: string): Promise<ChatMessage[]> {
    const response = await api.get(`/inbox/conversations/${conversationId}/messages`);
    return response.data.data.messages as ChatMessage[];
  },

  async startSellerConversation(sellerId: string): Promise<Conversation> {
    const response = await api.post(`/inbox/sellers/${sellerId}/conversation`);
    return response.data.data.conversation as Conversation;
  },

  async sendMessage(conversationId: string, content: string): Promise<ChatMessage> {
    const response = await api.post(`/inbox/conversations/${conversationId}/messages`, { content });
    return response.data.data.message as ChatMessage;
  },

  async markConversationRead(conversationId: string): Promise<void> {
    await api.post(`/inbox/conversations/${conversationId}/read`);
  },

  async markOrderRead(orderId: string): Promise<void> {
    await api.post(`/inbox/orders/${orderId}/read`);
  },

  async markAlertRead(alertId: string): Promise<void> {
    await api.post(`/inbox/alerts/${alertId}/read`);
  },

  async clearAlerts(): Promise<void> {
    await api.post('/inbox/alerts/clear');
  },
};

export default inboxService;
