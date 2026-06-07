import Constants from 'expo-constants';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  PermissionsAndroid,
  Platform,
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

type AgoraModule = typeof import('react-native-agora');

function getPermissionMessage(permissionType?: number): string {
  if (permissionType === 1) {
    return 'Camera permission is required to go live.';
  }

  if (permissionType === 2) {
    return 'Microphone permission is required to go live.';
  }

  return 'A required device permission is missing.';
}

async function ensurePublisherPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;

  const result = await PermissionsAndroid.requestMultiple([
    PermissionsAndroid.PERMISSIONS.CAMERA,
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
  ]);

  return Object.values(result).every(
    (value) => value === PermissionsAndroid.RESULTS.GRANTED,
  );
}

function assertAgoraSuccess(code: number, action: string): void {
  if (code < 0) {
    throw new Error(`Agora could not ${action} (code ${code}).`);
  }
}

function loadAgoraModule(): AgoraModule | null {
  try {
    return require('react-native-agora') as AgoraModule;
  } catch {
    return null;
  }
}

function getAgoraAvailabilityMessage(): string {
  if (Constants.appOwnership === 'expo') {
    return 'Live video needs an Android or iOS development build. Expo Go cannot load the Agora native module.';
  }

  return 'Live video is unavailable because the Agora native module is not linked in this build yet.';
}

export function AgoraVideoView({
  channelName,
  agoraToken,
  appId,
  role,
  uid = 0,
  muted = false,
  videoOff = false,
}: AgoraVideoViewProps) {
  const engineRef = useRef<any>(null);
  const handlerRef = useRef<any>(null);
  const [agoraModule, setAgoraModule] = useState<AgoraModule | null>(null);
  const [status, setStatus] = useState<'idle' | 'joining' | 'joined' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [remoteUid, setRemoteUid] = useState<number | null>(null);

  useEffect(() => {
    setAgoraModule(loadAgoraModule());
  }, []);

  const localCanvas = useMemo(
    () => ({
      uid: 0,
      renderMode: agoraModule?.RenderModeType?.RenderModeHidden ?? 1,
      sourceType: agoraModule?.VideoSourceType?.VideoSourceCameraPrimary ?? 0,
    }),
    [agoraModule],
  );

  const remoteCanvas = useMemo(
    () => ({
      uid: remoteUid ?? 0,
      renderMode: agoraModule?.RenderModeType?.RenderModeHidden ?? 1,
      sourceType: agoraModule?.VideoSourceType?.VideoSourceRemote ?? 1,
    }),
    [agoraModule, remoteUid],
  );

  useEffect(() => {
    if (!channelName || !appId || !agoraToken) {
      setStatus('error');
      setErrorMessage('Agora is not configured for this livestream yet.');
      return undefined;
    }

    if (!agoraModule) {
      setStatus('error');
      setErrorMessage(getAgoraAvailabilityMessage());
      return undefined;
    }

    let disposed = false;

    const initialize = async () => {
      try {
        setStatus('joining');
        setErrorMessage(null);
        setRemoteUid(null);

        if (role === 'publisher') {
          const granted = await ensurePublisherPermissions();
          if (!granted) {
            throw new Error('Camera and microphone permissions are required to start broadcasting.');
          }
        }

        const engine = agoraModule.createAgoraRtcEngine();
        engineRef.current = engine;

        assertAgoraSuccess(engine.initialize({ appId }), 'initialize the video engine');
        assertAgoraSuccess(
          engine.setChannelProfile(agoraModule.ChannelProfileType.ChannelProfileLiveBroadcasting),
          'set the live channel profile',
        );
        assertAgoraSuccess(
          engine.setClientRole(
            role === 'publisher'
              ? agoraModule.ClientRoleType.ClientRoleBroadcaster
              : agoraModule.ClientRoleType.ClientRoleAudience,
          ),
          'set the user role',
        );
        assertAgoraSuccess(engine.enableVideo(), 'enable video');

        if (role === 'publisher') {
          assertAgoraSuccess(engine.setupLocalVideo(localCanvas), 'prepare the local camera preview');
          assertAgoraSuccess(
            engine.startPreview(agoraModule.VideoSourceType.VideoSourceCameraPrimary),
            'start the local preview',
          );
        }

        const eventHandler = {
          onJoinChannelSuccess: () => {
            if (!disposed) {
              setStatus('joined');
            }
          },
          onUserJoined: (_connection: unknown, joinedUid: number) => {
            if (!disposed && role === 'subscriber') {
              setRemoteUid(joinedUid);
            }
          },
          onUserOffline: (_connection: unknown, offlineUid: number) => {
            if (!disposed && role === 'subscriber') {
              setRemoteUid((current) => current === offlineUid ? null : current);
            }
          },
          onPermissionError: (permissionType: number) => {
            if (!disposed) {
              setStatus('error');
              setErrorMessage(getPermissionMessage(permissionType));
            }
          },
        };

        handlerRef.current = eventHandler;
        engine.registerEventHandler(eventHandler);

        const options = new agoraModule.ChannelMediaOptions();
        options.clientRoleType = role === 'publisher'
          ? agoraModule.ClientRoleType.ClientRoleBroadcaster
          : agoraModule.ClientRoleType.ClientRoleAudience;
        options.publishCameraTrack = role === 'publisher';
        options.publishMicrophoneTrack = role === 'publisher';
        options.autoSubscribeAudio = true;
        options.autoSubscribeVideo = true;
        options.enableAudioRecordingOrPlayout = true;

        assertAgoraSuccess(
          engine.joinChannel(agoraToken, channelName, uid, options),
          'join the livestream channel',
        );
      } catch (error: any) {
        if (!disposed) {
          setStatus('error');
          setErrorMessage(error?.message ?? 'Unable to connect to the livestream.');
        }
      }
    };

    void initialize();

    return () => {
      disposed = true;
      const engine = engineRef.current;
      const handler = handlerRef.current;

      if (engine && handler) {
        engine.unregisterEventHandler(handler);
      }

      if (engine && agoraModule) {
        try {
          engine.leaveChannel();
        } catch {}

        try {
          if (role === 'publisher') {
            engine.stopPreview(agoraModule.VideoSourceType.VideoSourceCameraPrimary);
          }
        } catch {}

        try {
          engine.release();
        } catch {}
      }

      engineRef.current = null;
      handlerRef.current = null;
    };
  }, [agoraModule, appId, agoraToken, channelName, localCanvas, role, uid]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !agoraModule || role !== 'publisher') return;

    try {
      engine.enableLocalAudio(!muted);
      engine.muteLocalAudioStream(muted);
      engine.enableLocalVideo(!videoOff);
      engine.muteLocalVideoStream(videoOff);

      if (videoOff) {
        engine.stopPreview(agoraModule.VideoSourceType.VideoSourceCameraPrimary);
      } else {
        engine.startPreview(agoraModule.VideoSourceType.VideoSourceCameraPrimary);
      }
    } catch {}
  }, [agoraModule, muted, role, videoOff]);

  const RtcSurfaceView = agoraModule?.RtcSurfaceView;
  const showPublisherView = role === 'publisher' && !videoOff;
  const showSubscriberView = role === 'subscriber' && remoteUid !== null;
  const shouldRenderVideo = Boolean(RtcSurfaceView) && (showPublisherView || showSubscriberView);

  return (
    <View style={styles.container}>
      {shouldRenderVideo && RtcSurfaceView ? (
        <RtcSurfaceView
          canvas={role === 'publisher' ? localCanvas : remoteCanvas}
          style={styles.video}
        />
      ) : (
        <View style={styles.emptyVideo} />
      )}

      {status !== 'joined' || errorMessage || (role === 'subscriber' && remoteUid === null) || videoOff ? (
        <View style={styles.overlay}>
          {status === 'joining' ? <ActivityIndicator color="#FF8AA0" /> : null}
          <Text style={styles.badge}>
            {role === 'publisher' ? 'Broadcast' : 'Watching live'}
          </Text>
          <Text style={styles.title}>
            {errorMessage
              ? 'Live video unavailable'
              : videoOff
                ? 'Camera is off'
                : role === 'subscriber' && remoteUid === null
                  ? 'Waiting for the host video'
                  : status === 'joining'
                    ? 'Joining the livestream'
                    : 'Live video ready'}
          </Text>
          <Text numberOfLines={1} style={styles.meta}>{channelName}</Text>
          <Text style={styles.meta}>
            {errorMessage
              ? errorMessage
              : role === 'publisher'
                ? muted ? 'Microphone muted' : 'Microphone live'
                : 'Audio will start automatically when the host joins'}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09070B',
  },
  video: {
    flex: 1,
  },
  emptyVideo: {
    flex: 1,
    backgroundColor: '#09070B',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: 'rgba(9,7,11,0.34)',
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
