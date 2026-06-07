import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AgoraVideoView } from '@/components/livestream/AgoraVideoView';
import { BuyNowModal } from '@/components/livestream/BuyNowModal';
import { ChatPanel } from '@/components/livestream/ChatPanel';
import { PinnedProductStrip } from '@/components/livestream/PinnedProductStrip';
import { ReactionsBar } from '@/components/livestream/ReactionsBar';
import { useLivestream, formatDuration } from '@/hooks/useLivestream';
import { useUser } from '@/store/authStore';

export default function LivestreamViewerScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const router = useRouter();
  const user = useUser();
  const [chatInput, setChatInput] = useState('');
  const {
    session,
    messages,
    reactions,
    pinnedMessage,
    viewerCount,
    sessionDuration,
    isQAMode,
    connectionState,
    agoraToken,
    showBuyModal,
    isEndingSession,
    setShowBuyModal,
    sendMessage,
    sendReaction,
    pinMessage,
    toggleQAMode,
    endSession,
  } = useLivestream(sessionId, false);
  const isSessionOwner = session?.sellerId === user?.id;

  const handleSend = () => {
    if (!chatInput.trim()) return;
    sendMessage(chatInput.trim());
    setChatInput('');
  };

  const handleClose = async () => {
    if (!isSessionOwner) {
      router.back();
      return;
    }

    try {
      const didEnd = await endSession();
      if (didEnd) {
        router.replace('/(tabs)');
      }
    } catch (error: any) {
      Alert.alert('Could not end stream', error?.message ?? 'Please try again.');
    }
  };

  const confirmClose = () => {
    if (!isSessionOwner) {
      router.back();
      return;
    }

    Alert.alert(
      'End livestream?',
      'This closes the session for every viewer.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End stream',
          style: 'destructive',
          onPress: () => {
            void handleClose();
          },
        },
      ],
    );
  };

  if (!session) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>Connecting to live room...</Text>
      </View>
    );
  }

  if (session.status === 'ended') {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>This livestream has ended.</Text>
        <TouchableOpacity style={styles.backCta} onPress={() => router.back()}>
          <Text style={styles.backCtaText}>Back to shopping</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />

      <View style={styles.videoPane}>
        <AgoraVideoView
          channelName={session.channelName}
          agoraToken={agoraToken?.token ?? null}
          appId={agoraToken?.appId ?? null}
          uid={agoraToken?.uid}
          role="subscriber"
        />

        <SafeAreaView style={styles.topHud}>
          <View style={styles.topLeft}>
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveBadgeText}>LIVE</Text>
            </View>
            <View style={styles.hudPill}>
              <Text style={styles.hudText}>{formatDuration(sessionDuration)}</Text>
            </View>
          </View>
          <View style={styles.topRight}>
            <View style={styles.hudPill}>
              <Text style={styles.hudText}>{viewerCount} viewers</Text>
            </View>
            {isSessionOwner ? (
              <TouchableOpacity
                activeOpacity={0.86}
                onPress={confirmClose}
                style={[styles.closeButton, isEndingSession && styles.closeButtonDisabled]}
                disabled={isEndingSession}
              >
                <Text style={styles.closeButtonText}>
                  {isEndingSession ? 'Ending...' : 'Close'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </SafeAreaView>

        <View style={styles.bottomOverlay}>
          <Text style={styles.sellerName}>{session.sellerName}</Text>
          <Text style={styles.sessionTitle} numberOfLines={1}>{session.title}</Text>
        </View>

        {connectionState === 'reconnecting' ? (
          <View style={styles.reconnectBanner}>
            <Text style={styles.reconnectText}>Reconnecting...</Text>
          </View>
        ) : null}
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.bottomPane}
      >
        {session.pinnedProduct ? (
          <PinnedProductStrip product={session.pinnedProduct} onBuyNow={() => setShowBuyModal(true)} />
        ) : null}

        <View style={styles.chatArea}>
          <ChatPanel
            messages={messages}
            pinnedMessage={pinnedMessage}
            isSeller={false}
            sellerBrandColor={session.sellerBrandColor}
            onPinMessage={pinMessage}
          />
        </View>

        <ReactionsBar
          reactions={reactions}
          isQAMode={isQAMode}
          isSeller={false}
          onReaction={sendReaction}
          onToggleQA={toggleQAMode}
        />

        <View style={styles.inputRow}>
          <TextInput
            value={chatInput}
            onChangeText={setChatInput}
            onSubmitEditing={handleSend}
            placeholder={isQAMode ? 'Ask a question...' : 'Write a message...'}
            placeholderTextColor="#807684"
            style={styles.input}
            returnKeyType="send"
          />
          <TouchableOpacity
            activeOpacity={0.86}
            disabled={!chatInput.trim()}
            onPress={handleSend}
            style={[styles.sendButton, !chatInput.trim() && styles.sendButtonDisabled]}
          >
            <Text style={styles.sendButtonText}>Send</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <BuyNowModal
        visible={showBuyModal}
        product={session.pinnedProduct}
        sessionId={session.id}
        onClose={() => setShowBuyModal(false)}
        onSuccess={(orderId) => {
          setShowBuyModal(false);
          Alert.alert('Order placed', `Your live order ${orderId.slice(0, 8)} is confirmed.`);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#09060B',
  },
  loading: {
    flex: 1,
    backgroundColor: '#09060B',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
  },
  loadingText: {
    color: '#D3CDD4',
    fontSize: 15,
    fontWeight: '700',
  },
  backCta: {
    borderRadius: 999,
    backgroundColor: '#FF2D55',
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  backCtaText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
  videoPane: {
    width: '100%',
    aspectRatio: 9 / 16,
    backgroundColor: '#0F0910',
    position: 'relative',
  },
  topHud: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 12,
    paddingTop: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#FF2D55',
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  liveBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  hudPill: {
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  hudText: {
    color: '#F4F1F5',
    fontSize: 12,
    fontWeight: '800',
  },
  closeButton: {
    minWidth: 72,
    minHeight: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#D92D20',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  closeButtonDisabled: {
    opacity: 0.7,
  },
  closeButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  bottomOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
    paddingBottom: 14,
    paddingTop: 34,
    backgroundColor: 'rgba(0,0,0,0.18)',
  },
  sellerName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
  sessionTitle: {
    color: 'rgba(255,255,255,0.84)',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  reconnectBanner: {
    position: 'absolute',
    top: '48%',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  reconnectText: {
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.6)',
    color: '#FFC971',
    paddingHorizontal: 12,
    paddingVertical: 7,
    fontSize: 12,
    fontWeight: '800',
  },
  bottomPane: {
    flex: 1,
    backgroundColor: '#120A11',
  },
  chatArea: {
    flex: 1,
    maxHeight: 190,
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  input: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    color: '#F3F1F4',
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 12 : 9,
    fontSize: 14,
    fontWeight: '600',
  },
  sendButton: {
    borderRadius: 999,
    backgroundColor: '#FF2D55',
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  sendButtonDisabled: {
    opacity: 0.45,
  },
  sendButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
});
