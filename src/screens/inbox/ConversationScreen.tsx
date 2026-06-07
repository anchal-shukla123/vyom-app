import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors, Radius, Shadow, Spacing } from '@/constants';
import inboxService from '@/services/api/inboxService';
import { inboxSocket } from '@/services/inboxSocket.service';
import { useUser } from '@/store/authStore';
import { ChatMessage, MessageStatus, ReactionEmoji } from '@/types/inbox.types';

const QUICK_REACTIONS: ReactionEmoji[] = ['love', 'like', 'wow'];
const GLYPHS = {
  back: '<',
  store: 'S',
  warning: '!',
  send: '^',
} as const;

const Glyph = ({
  name,
  color,
  size = 14,
}: {
  name: keyof typeof GLYPHS;
  color: string;
  size?: number;
}) => (
  <Text style={{ color, fontSize: size, fontWeight: '800', lineHeight: size + 2 }}>
    {GLYPHS[name]}
  </Text>
);

const formatThreadTime = (value: string) =>
  new Date(value).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

const statusGlyph = (status: MessageStatus) => {
  if (status === 'read' || status === 'delivered') return '✓✓';
  return '✓';
};

export default function ConversationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    conversationId: string;
    sellerName?: string;
    sellerColor?: string;
    sellerId?: string;
    sellerAvatarUrl?: string;
  }>();
  const user = useUser();

  const conversationId = String(params.conversationId);
  const sellerName = params.sellerName ? String(params.sellerName) : 'Seller';
  const sellerColor = params.sellerColor ? String(params.sellerColor) : Colors.primary;
  const sellerAvatarUrl = params.sellerAvatarUrl ? String(params.sellerAvatarUrl) : null;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const typingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadMessages = useCallback(async () => {
    try {
      setError(null);
      const data = await inboxService.getMessages(conversationId);
      setMessages(data);
      await inboxService.markConversationRead(conversationId).catch(() => null);
      inboxSocket.markRead(conversationId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load messages.');
    } finally {
      setIsLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    let mounted = true;

    const setup = async () => {
      await inboxSocket.connect();
      if (!mounted) return;
      inboxSocket.joinConversation(conversationId);
      await loadMessages();
    };

    setup();

    const offMessage = inboxSocket.on('new_message', (payload: unknown) => {
      const message = payload as ChatMessage;
      if (message.conversationId !== conversationId) return;

      setMessages((prev) => {
        const withoutPending =
          message.senderId === user?.id
            ? prev.filter((item) => !(item.pending && item.content === message.content))
            : prev;
        return [...withoutPending, message];
      });
    });

    const offStatus = inboxSocket.on('message_status_update', (payload: unknown) => {
      const { messageId, status } = payload as { messageId: string; status: MessageStatus };
      setMessages((prev) =>
        prev.map((item) => (item.id === messageId ? { ...item, status, pending: false } : item))
      );
    });

    const offTypingStart = inboxSocket.on('typing_start', (payload: unknown) => {
      const data = payload as { conversationId: string };
      if (data.conversationId === conversationId) setIsTyping(true);
    });

    const offTypingStop = inboxSocket.on('typing_stop', (payload: unknown) => {
      const data = payload as { conversationId: string };
      if (data.conversationId === conversationId) setIsTyping(false);
    });

    const offReaction = inboxSocket.on('reaction_added', (payload: unknown) => {
      const { messageId, reaction } = payload as {
        messageId: string;
        reaction: ChatMessage['reactions'][number];
      };

      setMessages((prev) =>
        prev.map((message) => {
          if (message.id !== messageId || !reaction) return message;
          const rest = message.reactions.filter((item) => item.emoji !== reaction.emoji);
          return { ...message, reactions: [...rest, reaction] };
        })
      );
    });

    return () => {
      mounted = false;
      if (typingTimeout.current) clearTimeout(typingTimeout.current);
      inboxSocket.leaveConversation(conversationId);
      offMessage();
      offStatus();
      offTypingStart();
      offTypingStop();
      offReaction();
    };
  }, [conversationId, loadMessages, user?.id]);

  const groupedMessages = useMemo(
    () =>
      messages.map((message, index) => {
        const previous = messages[index - 1];
        const showDay =
          !previous ||
          new Date(previous.timestamp).toDateString() !== new Date(message.timestamp).toDateString();
        return { message, showDay };
      }),
    [messages]
  );

  const handleDraftChange = useCallback(
    (value: string) => {
      setDraft(value);
      inboxSocket.sendTyping(conversationId, value.trim().length > 0);

      if (typingTimeout.current) clearTimeout(typingTimeout.current);
      typingTimeout.current = setTimeout(() => inboxSocket.sendTyping(conversationId, false), 1000);
    },
    [conversationId]
  );

  const handleSend = useCallback(async () => {
    const content = draft.trim();
    if (!content || !user?.id) return;

    const tempId = `temp-${Date.now()}`;
    const optimistic: ChatMessage = {
      id: tempId,
      conversationId,
      senderId: user.id,
      senderName: user.name,
      content,
      timestamp: new Date().toISOString(),
      status: 'sent',
      reactions: [],
      pending: true,
    };

    setMessages((prev) => [...prev, optimistic]);
    setDraft('');
    inboxSocket.sendTyping(conversationId, false);

    if (inboxSocket.isConnected) {
      inboxSocket.sendMessage(conversationId, content, tempId);
      return;
    }

    try {
      const sentMessage = await inboxService.sendMessage(conversationId, content);
      setMessages((prev) =>
        prev.map((item) => (item.id === tempId ? { ...sentMessage, pending: false } : item))
      );
    } catch (err) {
      setMessages((prev) => prev.filter((item) => item.id !== tempId));
      setDraft(content);
      setError(err instanceof Error ? err.message : 'Failed to send message.');
    }
  }, [conversationId, draft, user]);

  const handleReaction = useCallback((messageId: string, emoji: ReactionEmoji) => {
    inboxSocket.addReaction(messageId, emoji);
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.safe}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.headerIcon}>
            <Glyph name="back" size={16} color={Colors.ink} />
          </TouchableOpacity>

          {sellerAvatarUrl ? (
            <Image source={{ uri: sellerAvatarUrl }} style={styles.headerAvatarImage} />
          ) : (
            <View style={[styles.headerAvatar, { backgroundColor: sellerColor }]}>
              <Text style={styles.headerAvatarText}>{sellerName.charAt(0).toUpperCase()}</Text>
            </View>
          )}

          <View style={styles.headerBody}>
            <Text style={styles.headerTitle}>{sellerName}</Text>
            <Text style={styles.headerSubtitle}>{isTyping ? 'typing...' : 'Buyer chat'}</Text>
          </View>

          {params.sellerId ? (
            <TouchableOpacity
              onPress={() => router.push({ pathname: '/seller/[sellerId]', params: { sellerId: String(params.sellerId) } })}
              style={styles.headerIcon}
            >
              <Glyph name="store" size={14} color={Colors.primary} />
            </TouchableOpacity>
          ) : (
            <View style={styles.headerSpacer} />
          )}
        </View>

        {error ? (
          <View style={styles.errorBanner}>
            <Glyph name="warning" size={14} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <FlatList
          data={groupedMessages}
          keyExtractor={(item) => item.message.id}
          contentContainerStyle={styles.messagesContent}
          onRefresh={loadMessages}
          refreshing={isLoading}
          renderItem={({ item }) => {
            const mine = item.message.senderId === user?.id;

            return (
              <View>
                {item.showDay ? (
                  <View style={styles.dayDivider}>
                    <Text style={styles.dayDividerText}>
                      {new Date(item.message.timestamp).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        weekday: 'short',
                      })}
                    </Text>
                  </View>
                ) : null}

                <View style={[styles.messageRow, mine ? styles.messageRowMine : styles.messageRowOther]}>
                  <View style={[styles.messageBubble, mine ? styles.messageBubbleMine : styles.messageBubbleOther]}>
                    <Text style={[styles.messageText, mine && styles.messageTextMine]}>{item.message.content}</Text>

                    {item.message.reactions.length ? (
                      <View style={styles.reactionsRow}>
                        {item.message.reactions.map((reaction) => (
                          <View key={reaction.emoji} style={styles.reactionChip}>
                            <Text style={styles.reactionChipText}>{reaction.emoji} {reaction.count}</Text>
                          </View>
                        ))}
                      </View>
                    ) : null}

                    <View style={styles.messageMetaRow}>
                      <Text style={[styles.messageMeta, mine && styles.messageMetaMine]}>
                        {formatThreadTime(item.message.timestamp)}
                      </Text>
                      {mine ? (
                        <Text style={[styles.messageMeta, mine && styles.messageMetaMine]}>
                          {statusGlyph(item.message.status)}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                </View>

                <View style={[styles.quickActions, mine ? styles.quickActionsMine : styles.quickActionsOther]}>
                  {QUICK_REACTIONS.map((emoji) => (
                    <Pressable key={emoji} onPress={() => handleReaction(item.message.id, emoji)} style={styles.quickReaction}>
                      <Text style={styles.quickReactionText}>{emoji}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            );
          }}
        />

        <View style={styles.composerWrap}>
          <View style={styles.composer}>
            <TextInput
              value={draft}
              onChangeText={handleDraftChange}
              placeholder="Send a quick update or question"
              placeholderTextColor={Colors.textTertiary}
              style={styles.composerInput}
              multiline
              maxLength={600}
            />
            <TouchableOpacity onPress={handleSend} style={[styles.sendButton, !draft.trim() && styles.sendButtonDisabled]} disabled={!draft.trim()}>
              <Glyph name="send" size={15} color={Colors.white} />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.gray50,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray200,
    gap: 10,
  },
  headerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.gray100,
  },
  headerSpacer: {
    width: 36,
  },
  headerAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarImage: {
    width: 42,
    height: 42,
    borderRadius: 21,
  },
  headerAvatarText: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: '800',
  },
  headerBody: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.ink,
  },
  headerSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  errorBanner: {
    marginHorizontal: Spacing[4],
    marginTop: Spacing[3],
    backgroundColor: Colors.errorBg,
    borderColor: Colors.errorBorder,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  errorText: {
    flex: 1,
    color: Colors.error,
    fontSize: 13,
  },
  messagesContent: {
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[4],
    paddingBottom: 24,
  },
  dayDivider: {
    alignItems: 'center',
    marginVertical: 12,
  },
  dayDividerText: {
    fontSize: 12,
    color: Colors.textSecondary,
    backgroundColor: Colors.gray100,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  messageRow: {
    marginBottom: 6,
  },
  messageRowMine: {
    alignItems: 'flex-end',
  },
  messageRowOther: {
    alignItems: 'flex-start',
  },
  messageBubble: {
    maxWidth: '82%',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
    ...Shadow.sm,
  },
  messageBubbleMine: {
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 6,
  },
  messageBubbleOther: {
    backgroundColor: Colors.white,
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    borderColor: Colors.gray200,
  },
  messageText: {
    fontSize: 14,
    color: Colors.ink,
    lineHeight: 20,
  },
  messageTextMine: {
    color: Colors.white,
  },
  messageMetaRow: {
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'flex-end',
    marginTop: 8,
  },
  messageMeta: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  messageMetaMine: {
    color: 'rgba(255,255,255,0.82)',
  },
  reactionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  reactionChip: {
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  reactionChipText: {
    fontSize: 12,
    color: Colors.ink,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 14,
  },
  quickActionsMine: {
    justifyContent: 'flex-end',
  },
  quickActionsOther: {
    justifyContent: 'flex-start',
  },
  quickReaction: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.gray200,
  },
  quickReactionText: {
    fontSize: 13,
  },
  composerWrap: {
    padding: Spacing[4],
    paddingTop: Spacing[2],
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.gray200,
  },
  composer: {
    backgroundColor: Colors.gray50,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.gray200,
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  composerInput: {
    flex: 1,
    maxHeight: 110,
    fontSize: 14,
    color: Colors.textPrimary,
    paddingTop: 6,
    paddingBottom: 6,
  },
  sendButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.45,
  },
});
