import { useCallback, useEffect, useRef, useState } from 'react';
import { livestreamService } from '@/services/livestreamService';
import { livestreamSocket } from '@/services/livestreamSocketService';
import {
  LivestreamMessage,
  LivestreamProduct,
  LivestreamReactionType,
  LivestreamState,
  QAQuestion,
} from '@/types/livestream.types';
import { useUser } from '@/store/authStore';

const MAX_MESSAGES = 120;
const EMPTY_REACTIONS: Record<LivestreamReactionType, number> = {
  love: 0,
  fire: 0,
  clap: 0,
};

const toQuestion = (message: LivestreamMessage): QAQuestion => ({
  id: message.id,
  sessionId: message.sessionId,
  userId: message.userId,
  username: message.username,
  question: message.text,
  isAnswered: Boolean(message.isAnswered),
  isPinned: message.isPinned,
  timestamp: message.timestamp,
});

export function useLivestream(sessionId: string, isSeller = false) {
  const user = useUser();
  const [state, setState] = useState<LivestreamState>({
    session: null,
    messages: [],
    reactions: { ...EMPTY_REACTIONS },
    questions: [],
    isQAMode: false,
    isMuted: false,
    isVideoOff: false,
    connectionState: 'connecting',
    agoraToken: null,
  });
  const [viewerCount, setViewerCount] = useState(0);
  const [pinnedMessage, setPinnedMessage] = useState<LivestreamMessage | null>(null);
  const [showBuyModal, setShowBuyModal] = useState(false);
  const [sessionDuration, setSessionDuration] = useState(0);
  const [isEndingSession, setIsEndingSession] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isSessionOwner = state.session?.sellerId === user?.id;
  const canManageSession = isSeller || isSessionOwner;
  const stopDurationTicker = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!sessionId || !user?.id) return undefined;

    let alive = true;

    const startDurationTicker = (startedAt: string) => {
      stopDurationTicker();
      const elapsed = Math.max(
        0,
        Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000),
      );
      setSessionDuration(elapsed);
      timerRef.current = setInterval(() => {
        setSessionDuration((value) => value + 1);
      }, 1000);
    };

    const init = async () => {
      try {
        const [session, history] = await Promise.all([
          livestreamService.getSession(sessionId),
          livestreamService.getChatHistory(sessionId),
        ]);
        if (!alive) return;

        setState((current) => ({
          ...current,
          session,
          messages: history,
          reactions: session.reactions ?? { ...EMPTY_REACTIONS },
          questions: history.filter((message) => message.type === 'question').map(toQuestion),
          isQAMode: Boolean(session.qaEnabled),
        }));
        setViewerCount(session.viewerCount ?? 0);

        if (session.startedAt) {
          startDurationTicker(session.startedAt);
        }

        try {
          const token = await livestreamService.getAgoraToken(
            sessionId,
            isSeller ? 'publisher' : 'subscriber',
          );
          if (!alive) return;
          setState((current) => ({ ...current, agoraToken: token }));
        } catch {
          if (!alive) return;
          setState((current) => ({ ...current, agoraToken: null }));
        }
      } catch {
        if (!alive) return;
        setState((current) => ({
          ...current,
          connectionState: 'disconnected',
        }));
      }
    };

    const connectSocket = async () => {
      await livestreamSocket.connect();
      livestreamSocket.joinSession(sessionId);

      livestreamSocket.onConnectionStateChange((connectionState) => {
        if (!alive) return;
        setState((current) => ({ ...current, connectionState }));
      });

      livestreamSocket.onViewerCount((count) => {
        if (!alive) return;
        setViewerCount(count);
      });

      livestreamSocket.onNewMessage((message) => {
        if (!alive) return;

        setState((current) => {
          const messages = [...current.messages, message].slice(-MAX_MESSAGES);
          const questions = message.type === 'question'
            ? [...current.questions, toQuestion(message)]
            : current.questions;

          return { ...current, messages, questions };
        });
      });

      livestreamSocket.onReactionUpdate((type, count, reactions) => {
        if (!alive) return;
        setState((current) => ({
          ...current,
          reactions: reactions ? reactions : {
            ...current.reactions,
            [type]: count,
          },
        }));
      });

      livestreamSocket.onMessagePinned((message) => {
        if (!alive) return;
        setPinnedMessage(message);
        setTimeout(() => {
          if (!alive) return;
          setPinnedMessage((current) => current?.id === message.id ? null : current);
        }, 10000);
      });

      livestreamSocket.onProductPinned((product: LivestreamProduct) => {
        if (!alive) return;
        setState((current) => ({
          ...current,
          session: current.session ? { ...current.session, pinnedProduct: product } : current.session,
        }));
      });

      livestreamSocket.onQAToggled((enabled) => {
        if (!alive) return;
        setState((current) => ({ ...current, isQAMode: enabled }));
      });

      livestreamSocket.onNewQuestion((question) => {
        if (!alive) return;
        setState((current) => ({
          ...current,
          questions: current.questions.some((item) => item.id === question.id)
            ? current.questions
            : [...current.questions, question],
        }));
      });

      livestreamSocket.onSessionEnded(() => {
        if (!alive) return;
        stopDurationTicker();
        setViewerCount(0);
        setShowBuyModal(false);
        livestreamSocket.leaveSession();
        setState((current) => ({
          ...current,
          agoraToken: null,
          session: current.session ? {
            ...current.session,
            status: 'ended',
            isLive: false,
            endedAt: current.session.endedAt ?? new Date().toISOString(),
            viewerCount: 0,
          } : current.session,
        }));
      });
    };

    init();
    connectSocket();

    return () => {
      alive = false;
      stopDurationTicker();
      livestreamSocket.leaveSession();
      livestreamSocket.removeAllListeners();
    };
  }, [isSeller, sessionId, stopDurationTicker, user?.id]);

  const sendMessage = useCallback((text: string) => {
    if (!text.trim()) return;
    const messageType = state.isQAMode && !isSeller ? 'question' : 'chat';
    livestreamSocket.sendMessage(text.trim(), messageType);
  }, [isSeller, state.isQAMode]);

  const sendReaction = useCallback((type: LivestreamReactionType) => {
    livestreamSocket.sendReaction(type);
  }, []);

  const pinMessage = useCallback((messageId: string) => {
    if (!canManageSession) return;
    livestreamSocket.pinMessage(messageId);
  }, [canManageSession]);

  const pinProduct = useCallback((productId: string) => {
    if (!canManageSession) return;
    livestreamSocket.pinProduct(productId);
  }, [canManageSession]);

  const toggleQAMode = useCallback(() => {
    if (!canManageSession) return;
    const nextValue = !state.isQAMode;
    setState((current) => ({ ...current, isQAMode: nextValue }));
    livestreamSocket.toggleQAMode(nextValue);
  }, [canManageSession, state.isQAMode]);

  const answerQuestion = useCallback((questionId: string) => {
    if (!canManageSession) return;
    livestreamSocket.answerQuestion(questionId);
    setState((current) => ({
      ...current,
      questions: current.questions.map((question) => (
        question.id === questionId
          ? { ...question, isAnswered: true }
          : question
      )),
    }));
  }, [canManageSession]);

  const toggleMute = useCallback(() => {
    setState((current) => ({ ...current, isMuted: !current.isMuted }));
  }, []);

  const toggleVideo = useCallback(() => {
    setState((current) => ({ ...current, isVideoOff: !current.isVideoOff }));
  }, []);

  const endSession = useCallback(async () => {
    if (!canManageSession || !sessionId || isEndingSession) return false;

    setIsEndingSession(true);

    try {
      const endedSession = await livestreamService.endSession(sessionId);
      stopDurationTicker();
      setState((current) => ({
        ...current,
        agoraToken: null,
        session: endedSession,
      }));
      setViewerCount(0);
      setShowBuyModal(false);
      livestreamSocket.leaveSession();
      return true;
    } catch (error) {
      throw error;
    } finally {
      setIsEndingSession(false);
    }
  }, [canManageSession, isEndingSession, sessionId, stopDurationTicker]);

  return {
    ...state,
    viewerCount,
    pinnedMessage,
    showBuyModal,
    sessionDuration,
    isEndingSession,
    setShowBuyModal,
    sendMessage,
    sendReaction,
    pinMessage,
    pinProduct,
    toggleQAMode,
    answerQuestion,
    toggleMute,
    toggleVideo,
    endSession,
  };
}

export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
  }

  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
}
