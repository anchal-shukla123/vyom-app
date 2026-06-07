import React, { useRef } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LivestreamReactionType } from '@/types/livestream.types';

const REACTIONS: Array<{ type: LivestreamReactionType; emoji: string }> = [
  { type: 'love', emoji: '❤' },
  { type: 'fire', emoji: '🔥' },
  { type: 'clap', emoji: '👏' },
];

interface ReactionsBarProps {
  reactions: Record<LivestreamReactionType, number>;
  isQAMode: boolean;
  isSeller: boolean;
  onReaction: (type: LivestreamReactionType) => void;
  onToggleQA: () => void;
}

export function ReactionsBar({
  reactions,
  isQAMode,
  isSeller,
  onReaction,
  onToggleQA,
}: ReactionsBarProps) {
  return (
    <View style={styles.container}>
      <View style={styles.reactionGroup}>
        {REACTIONS.map((reaction) => (
          <ReactionChip
            key={reaction.type}
            emoji={reaction.emoji}
            count={reactions[reaction.type] ?? 0}
            onPress={() => onReaction(reaction.type)}
          />
        ))}
      </View>

      <TouchableOpacity
        activeOpacity={0.82}
        disabled={!isSeller}
        onPress={onToggleQA}
        style={[styles.qaButton, isQAMode && styles.qaButtonActive, !isSeller && styles.qaButtonDisabled]}
      >
        <Text style={[styles.qaText, isQAMode && styles.qaTextActive]}>
          {isQAMode ? 'Q&A live' : 'Q&A mode'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function ReactionChip({
  emoji,
  count,
  onPress,
}: {
  emoji: string;
  count: number;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.9, duration: 70, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity activeOpacity={0.84} style={styles.reactionChip} onPress={handlePress}>
        <Text style={styles.emoji}>{emoji}</Text>
        <Text style={styles.count}>{formatCount(count)}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const formatCount = (count: number) => (
  count >= 1000 ? `${(count / 1000).toFixed(1)}k` : String(count)
);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 10,
  },
  reactionGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  reactionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  emoji: {
    fontSize: 14,
  },
  count: {
    color: '#F2F2F5',
    fontSize: 12,
    fontWeight: '800',
  },
  qaButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: 'rgba(255,77,109,0.38)',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  qaButtonActive: {
    backgroundColor: 'rgba(255,77,109,0.18)',
    borderColor: '#FF4D6D',
  },
  qaButtonDisabled: {
    opacity: 0.55,
  },
  qaText: {
    color: '#C3C0C6',
    fontSize: 12,
    fontWeight: '800',
  },
  qaTextActive: {
    color: '#FF7B94',
  },
});
