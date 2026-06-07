import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

type StorageValue = string | null;

const webStorage = {
  async getItem(key: string): Promise<StorageValue> {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage failures on web and let auth continue in-memory.
    }
  },

  async removeItem(key: string): Promise<void> {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage failures on web and let auth continue in-memory.
    }
  },
};

const nativeStorage = {
  getItem(key: string) {
    return SecureStore.getItemAsync(key);
  },

  setItem(key: string, value: string) {
    return SecureStore.setItemAsync(key, value);
  },

  removeItem(key: string) {
    return SecureStore.deleteItemAsync(key);
  },
};

export const appStorage = Platform.OS === 'web' ? webStorage : nativeStorage;
