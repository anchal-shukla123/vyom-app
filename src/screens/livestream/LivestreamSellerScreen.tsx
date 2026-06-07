import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useNavigation } from '@react-navigation/native';
import { AgoraVideoView } from '@/components/livestream/AgoraVideoView';
import { ChatPanel } from '@/components/livestream/ChatPanel';
import { PinnedProductStrip } from '@/components/livestream/PinnedProductStrip';
import { ReactionsBar } from '@/components/livestream/ReactionsBar';
import { fetchMyProducts } from '@/services/postService';
import { useLivestream, formatDuration } from '@/hooks/useLivestream';
import { useUser } from '@/store/authStore';

type SellerProduct = {
  id: string;
  name: string;
  price: number;
  images?: string[];
  in_stock?: boolean;
};

export default function LivestreamSellerScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const router = useRouter();
  const navigation = useNavigation();
  const user = useUser();
  const allowLeaveRef = useRef(false);
  const [showQuestions, setShowQuestions] = useState(false);
  const [showProducts, setShowProducts] = useState(false);
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const {
    session,
    messages,
    questions,
    reactions,
    pinnedMessage,
    viewerCount,
    sessionDuration,
    isQAMode,
    isMuted,
    isVideoOff,
    agoraToken,
    isEndingSession,
    sendReaction,
    pinMessage,
    pinProduct,
    toggleQAMode,
    answerQuestion,
    toggleMute,
    toggleVideo,
    endSession,
  } = useLivestream(sessionId, true);

  useEffect(() => {
    if (!user?.id) return;
    setLoadingProducts(true);
    fetchMyProducts(user.id)
      .then((items) => setProducts(items ?? []))
      .catch(() => setProducts([]))
      .finally(() => setLoadingProducts(false));
  }, [user?.id]);

  const pendingQuestions = useMemo(
    () => questions.filter((question) => !question.isAnswered),
    [questions],
  );
  const isSessionOwner = session?.sellerId === user?.id;

  const finishAndExit = useCallback(() => {
    allowLeaveRef.current = true;
    router.replace('/(tabs)');
  }, [router]);

  const handleEndStream = useCallback(async () => {
    try {
      const didEnd = await endSession();
      if (didEnd) {
        finishAndExit();
      }
    } catch (error: any) {
      Alert.alert('Could not end stream', error?.message ?? 'Please try again.');
    }
  }, [endSession, finishAndExit]);

  const confirmEndStream = useCallback(() => {
    Alert.alert(
      'End livestream?',
      'This closes the session for every viewer.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End stream',
          style: 'destructive',
          onPress: () => {
            void handleEndStream();
          },
        },
      ],
    );
  }, [handleEndStream]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (event: any) => {
      if (allowLeaveRef.current || !session?.isLive || isEndingSession) return;

      event.preventDefault();
      confirmEndStream();
    });

    return unsubscribe;
  }, [confirmEndStream, isEndingSession, navigation, session?.isLive]);

  if (!session) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color="#FF4D6D" />
        <Text style={styles.loadingText}>Starting your live room...</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.videoPane}>
        <AgoraVideoView
          channelName={session.channelName}
          agoraToken={agoraToken?.token ?? null}
          appId={agoraToken?.appId ?? null}
          uid={agoraToken?.uid}
          role="publisher"
          muted={isMuted}
          videoOff={isVideoOff}
        />

        <SafeAreaView style={styles.topHud}>
          <View style={styles.topLeft}>
            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveBadgeText}>LIVE</Text>
            </View>
            <View style={styles.pill}>
              <Text style={styles.pillText}>{formatDuration(sessionDuration)}</Text>
            </View>
          </View>

          <View style={styles.topRight}>
            <View style={styles.pill}>
              <Text style={styles.pillText}>{viewerCount} viewers</Text>
            </View>
            {isSessionOwner ? (
              <TouchableOpacity
                activeOpacity={0.86}
                onPress={confirmEndStream}
                style={[styles.endButton, isEndingSession && styles.endButtonDisabled]}
                disabled={isEndingSession}
              >
                <Text style={styles.endButtonText}>
                  {isEndingSession ? 'Ending...' : 'Close'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </SafeAreaView>

        <View style={styles.sideRail}>
          <CircleButton active={isMuted} label={isMuted ? 'Unmute' : 'Mute'} onPress={toggleMute} />
          <CircleButton active={isVideoOff} label={isVideoOff ? 'Video on' : 'Video off'} onPress={toggleVideo} />
          <CircleButton active={showQuestions} label={`Q&A ${pendingQuestions.length || ''}`.trim()} onPress={() => {
            setShowQuestions((value) => !value);
            setShowProducts(false);
          }} />
          <CircleButton active={showProducts} label="Products" onPress={() => {
            setShowProducts((value) => !value);
            setShowQuestions(false);
          }} />
        </View>
      </View>

      <View style={styles.bottomPane}>
        {session.pinnedProduct ? (
          <PinnedProductStrip product={session.pinnedProduct} onBuyNow={() => {}} />
        ) : null}

        {showQuestions ? (
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Questions waiting</Text>
            <FlatList
              data={pendingQuestions}
              keyExtractor={(item) => item.id}
              ListEmptyComponent={<Text style={styles.empty}>No unanswered questions yet.</Text>}
              renderItem={({ item }) => (
                <View style={styles.questionCard}>
                  <Text style={styles.questionName}>{item.username}</Text>
                  <Text style={styles.questionText}>{item.question}</Text>
                  <TouchableOpacity style={styles.inlineAction} onPress={() => answerQuestion(item.id)}>
                    <Text style={styles.inlineActionText}>Mark answered</Text>
                  </TouchableOpacity>
                </View>
              )}
            />
          </View>
        ) : showProducts ? (
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Pin a product</Text>
            {loadingProducts ? (
              <ActivityIndicator color="#FF4D6D" />
            ) : (
              <FlatList
                data={products}
                keyExtractor={(item) => item.id}
                ListEmptyComponent={<Text style={styles.empty}>Add products first to pin them during the live.</Text>}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    activeOpacity={0.86}
                    onPress={() => pinProduct(item.id)}
                    style={styles.productCard}
                  >
                    <View style={styles.productCopy}>
                      <Text style={styles.productName}>{item.name}</Text>
                      <Text style={styles.productMeta}>INR {Number(item.price ?? 0).toLocaleString('en-IN')}</Text>
                    </View>
                    <Text style={styles.productAction}>Pin</Text>
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        ) : (
          <View style={styles.chatArea}>
            <ChatPanel
              messages={messages}
              pinnedMessage={pinnedMessage}
              isSeller
              sellerBrandColor={session.sellerBrandColor}
              onPinMessage={pinMessage}
            />
          </View>
        )}

        <ReactionsBar
          reactions={reactions}
          isQAMode={isQAMode}
          isSeller
          onReaction={sendReaction}
          onToggleQA={toggleQAMode}
        />
      </View>
    </View>
  );
}

function CircleButton({
  active,
  label,
  onPress,
}: {
  active?: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity activeOpacity={0.84} style={[styles.circleButton, active && styles.circleButtonActive]} onPress={onPress}>
      <Text style={styles.circleButtonText}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#09060B',
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#09060B',
  },
  loadingText: {
    color: '#C8C2CA',
    fontSize: 14,
    fontWeight: '700',
  },
  videoPane: {
    width: '100%',
    aspectRatio: 9 / 16,
    position: 'relative',
    backgroundColor: '#0D0910',
  },
  topHud: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 12,
    paddingTop: 28,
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
    borderRadius: 8,
    backgroundColor: '#FF2D55',
    paddingHorizontal: 10,
    paddingVertical: 5,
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
  pill: {
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.48)',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pillText: {
    color: '#F4F2F5',
    fontSize: 12,
    fontWeight: '800',
  },
  endButton: {
    minWidth: 72,
    minHeight: 38,
    borderRadius: 12,
    backgroundColor: '#D92D20',
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endButtonDisabled: {
    opacity: 0.7,
  },
  endButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  sideRail: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    gap: 10,
  },
  circleButton: {
    minWidth: 62,
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.54)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 12,
  },
  circleButtonActive: {
    backgroundColor: 'rgba(255,77,109,0.28)',
    borderColor: '#FF4D6D',
  },
  circleButtonText: {
    color: '#F7F6F8',
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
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
  panel: {
    flex: 1,
    maxHeight: 230,
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  panelTitle: {
    color: '#F6F4F7',
    fontSize: 13,
    fontWeight: '900',
    marginBottom: 10,
  },
  empty: {
    color: '#A99EAB',
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 18,
  },
  questionCard: {
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 12,
    marginBottom: 10,
  },
  questionName: {
    color: '#FF9CB0',
    fontSize: 11,
    fontWeight: '900',
    marginBottom: 4,
  },
  questionText: {
    color: '#F5F3F6',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  inlineAction: {
    alignSelf: 'flex-start',
    marginTop: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,77,109,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  inlineActionText: {
    color: '#FF7F98',
    fontSize: 11,
    fontWeight: '900',
  },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 12,
    marginBottom: 10,
  },
  productCopy: {
    flex: 1,
    paddingRight: 12,
  },
  productName: {
    color: '#F6F4F7',
    fontSize: 13,
    fontWeight: '900',
  },
  productMeta: {
    color: '#C5BDC6',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  productAction: {
    color: '#FF7B94',
    fontSize: 12,
    fontWeight: '900',
  },
});
