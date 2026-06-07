import { ColorSchemeName, useColorScheme } from 'react-native';
import { create } from 'zustand';
import { appStorage } from '@/lib/storage';

export type AppThemeMode = 'system' | 'light' | 'dark';

const THEME_STORAGE_KEY = 'vyom_theme_mode';

interface ThemeState {
  mode: AppThemeMode;
  isHydrated: boolean;
  hydrateTheme: () => Promise<void>;
  setThemeMode: (mode: AppThemeMode) => Promise<void>;
}

export const appThemeColors = {
  light: {
    background: '#FAFAF8',
    surface: '#FFFFFF',
    raised: '#FFFFFF',
    text: '#0F0F1A',
    muted: '#5A5A72',
    subtle: '#A8A79F',
    border: '#E9E8E4',
    input: '#F4F3F0',
    primary: '#FF4D6D',
    primarySoft: '#FFF0F3',
    danger: '#DC2626',
  },
  dark: {
    background: '#080A0F',
    surface: '#101620',
    raised: '#17202C',
    text: '#F7FAFC',
    muted: '#A7B0C0',
    subtle: '#778195',
    border: '#252C38',
    input: '#151D29',
    primary: '#FF6B85',
    primarySoft: 'rgba(255,107,133,0.16)',
    danger: '#F87171',
  },
} as const;

const normalizeMode = (value: string | null): AppThemeMode =>
  value === 'light' || value === 'dark' || value === 'system' ? value : 'light';

export const resolveThemeMode = (mode: AppThemeMode, systemScheme: ColorSchemeName) =>
  mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

export const useThemeStore = create<ThemeState>((set) => ({
  mode: 'light',
  isHydrated: false,

  hydrateTheme: async () => {
    const stored = await appStorage.getItem(THEME_STORAGE_KEY);
    set({ mode: normalizeMode(stored), isHydrated: true });
  },

  setThemeMode: async (mode) => {
    await appStorage.setItem(THEME_STORAGE_KEY, mode);
    set({ mode });
  },
}));

export const useAppTheme = () => {
  const systemScheme = useColorScheme();
  const mode = useThemeStore((state) => state.mode);
  const resolved = resolveThemeMode(mode, systemScheme);

  return {
    mode,
    resolved,
    isDark: resolved === 'dark',
    colors: appThemeColors[resolved],
  };
};
