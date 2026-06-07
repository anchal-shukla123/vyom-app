import React, { useEffect, useRef } from 'react';
import {
  Animated,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LivestreamMessage } from '@/types/livestream.types';

interface ChatPanelProps {
  messages: LivestreamMessage[];
  pinnedMessage: LivestreamMessage | null;
  isSeller: boolean;
  sellerBrandColor: string;
  onPinMessage: (messageId: string) => void;
}

const MAX_VISIBLE_MESSAGES = 5;

export function ChatPanel({
  messages,
  pinnedMessage,
  isSeller,
  sellerBrandColor,
  onPinMessage,
}: ChatPanelProps) {
  const bannerOffset = useRef(new Animated.Value(-48)).current;
  const visibleMessages = messages.slice(-MAX_VISIBLE_MESSAGES);

  useEffect(() => {
    Animated.timing(bannerOffset, {
      toValue: pinnedMessage ? 0 : -48,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }, [bannerOffset, pinnedMessage]);

  return (
    <View style={styles.container}>
      {pinnedMessage ? (
        <Animated.View style={[styles.pinnedBanner, { transform: [{ translateY: bannerOffset }] }]}>
          <Text style={styles.pinnedLabel}>PINNED</Text>
          <Text style={styles.pinnedText} numberOfLines={1}>{pinnedMessage.text}</Text>
        </Animated.View>
      ) : null}

      <FlatList
        data={visibleMessages}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.88}
            style={styles.row}
            onLongPress={isSeller ? () => onPinMessage(item.id) : undefined}
          >
            <View style={[styles.avatar, { backgroundColor: item.avatarColor }]}>
              <Text style={styles.avatarText}>{item.username.slice(0, 1).toUpperCase()}</Text>
            </View>
            <View style={styles.copy}>
              <Text style={[styles.name, item.isSeller && { color: sellerBrandColor }]}>
                {item.username}
                {item.isSeller ? '  Shop' : ''}
                {item.type === 'question' ? '  ?' : ''}
              </Text>
              <Text style={styles.message} numberOfLines={2}>{item.text}</Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  pinnedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,77,109,0.16)',
    borderLeftWidth: 3,
    borderLeftColor: '#FF4D6D',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 6,
  },
  pinnedLabel: {
    color: '#FF4D6D',
    fontSize: 10,
    fontWeight: '800',
  },
  pinnedText: {
    flex: 1,
    color: '#F5F5F7',
    fontSize: 12,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 4,
  },
  avatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  copy: {
    flex: 1,
  },
  name: {
    color: '#BCB8C2',
    fontSize: 11,
    fontWeight: '800',
  },
  message: {
    color: '#F2F2F5',
    fontSize: 12.5,
    lineHeight: 17,
  },
});
