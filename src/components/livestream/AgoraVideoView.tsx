import React from 'react';
import {
  StyleSheet,
  Text,
  View,
} from 'react-native';

interface AgoraVideoViewProps {
  channelName: string;
  agoraToken?: string | null;
  appId?: string | null;
  role: 'publisher' | 'subscriber';
  uid?: number;
  muted?: boolean;
  videoOff?: boolean;
}

export function AgoraVideoView({
  channelName,
  agoraToken,
  appId,
  role,
  muted = false,
  videoOff = false,
}: AgoraVideoViewProps) {
  const configured = Boolean(channelName && appId && agoraToken);

  return (
    <View style={styles.container}>
      <View style={styles.backdropGlow} />
      <View style={styles.frame}>
        <Text style={styles.badge}>{role === 'publisher' ? 'Broadcast' : 'Watching live'}</Text>
        <Text style={styles.title}>
          {videoOff ? 'Camera is off' : configured ? 'Live video is available on mobile builds' : 'Configure Agora to stream video'}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>{channelName}</Text>
        <Text style={styles.meta}>
          {configured
            ? 'Use an Android or iOS dev build to preview the real Agora stream.'
            : muted ? 'Microphone muted' : 'Microphone live'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09070B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdropGlow: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 180,
    backgroundColor: 'rgba(255,77,109,0.12)',
  },
  frame: {
    width: '82%',
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: 20,
    paddingVertical: 26,
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    color: '#FF8AA0',
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  title: {
    color: '#F8F7F9',
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  meta: {
    color: '#C2BBC3',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
});
