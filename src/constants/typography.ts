import { Platform } from 'react-native';

export const FontFamily = {
  regular:     Platform.select({ ios: 'System',        android: 'Roboto' })!,
  medium:      Platform.select({ ios: 'System',        android: 'Roboto-Medium' })!,
  semiBold:    Platform.select({ ios: 'System',        android: 'Roboto-Medium' })!,
  bold:        Platform.select({ ios: 'System',        android: 'Roboto-Bold' })!,
  extraBold:   Platform.select({ ios: 'System',        android: 'Roboto-Bold' })!,
} as const;

export const FontSize = {
  xs:    11,
  sm:    13,
  base:  15,
  md:    17,
  lg:    19,
  xl:    22,
  '2xl': 26,
  '3xl': 30,
  '4xl': 36,
  '5xl': 44,
} as const;

export const LineHeight = {
  tight:   1.2,
  normal:  1.5,
  relaxed: 1.75,
} as const;
