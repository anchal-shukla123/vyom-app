import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { Colors } from '@/constants';

type ToastType = 'success' | 'error' | 'info';
type ToastItem = { id: number; message: string; type: ToastType; duration: number };

const ToastContext = createContext<{ show: (message: string, type?: ToastType, duration?: number) => void }>({
  show: () => {},
});

let notify: (message: string, type?: ToastType, duration?: number) => void = () => {};

export const showToast = (message: string, type: ToastType = 'success', duration = 2200) => {
  notify(message, type, duration);
};

function ToastMessage({ item, onDone }: { item: ToastItem; onDone: (id: number) => void }) {
  const y = useRef(new Animated.Value(-40)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const color = item.type === 'error' ? Colors.error : item.type === 'info' ? Colors.blue : Colors.success;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(y, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(y, { toValue: -30, duration: 160, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0, duration: 160, useNativeDriver: true }),
      ]).start(() => onDone(item.id));
    }, item.duration);

    return () => clearTimeout(timer);
  }, [item.duration, item.id, onDone, opacity, y]);

  return (
    <Animated.View style={[styles.toast, { borderColor: color, transform: [{ translateY: y }], opacity }]}>
      <Text style={[styles.toastIcon, { color }]}>{item.type === 'error' ? '!' : '✓'}</Text>
      <Text style={styles.toastText} numberOfLines={3} ellipsizeMode="tail">{item.message}</Text>
    </Animated.View>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const show = useCallback((message: string, type: ToastType = 'success', duration = 2200) => {
    const id = ++counter.current;
    setItems((prev) => [...prev, { id, message, type, duration }]);
  }, []);

  useEffect(() => {
    notify = show;
  }, [show]);

  const remove = useCallback((id: number) => {
    setItems((prev) => prev.filter((x) => x.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <View pointerEvents="none" style={[styles.container, { top: Platform.OS === 'ios' ? 60 : 42 }]}>
        {items.map((item) => <ToastMessage key={item.id} item={item} onDone={remove} />)}
      </View>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

const styles = StyleSheet.create({
  container: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 9999 },
  toast: {
    minWidth: 180,
    maxWidth: '90%',
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toastIcon: { width: 18, textAlign: 'center', fontSize: 16, fontWeight: '900' },
  toastText: { color: Colors.textPrimary, flex: 1, fontWeight: '700', lineHeight: 19 },
});
