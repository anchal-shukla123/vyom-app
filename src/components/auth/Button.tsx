import React, { useRef } from 'react';
import {
  TouchableOpacity, Text, ActivityIndicator,
  StyleSheet, Animated, View,
} from 'react-native';
import { Colors, FontSize, Spacing, Radius } from '@/constants';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps {
  title:      string;
  onPress:    () => void;
  variant?:   Variant;
  loading?:   boolean;
  disabled?:  boolean;
  style?:     object;
  textStyle?: object;
  leftIcon?:  React.ReactNode;
  size?:      'sm' | 'md' | 'lg';
}

const Button: React.FC<ButtonProps> = ({
  title, onPress, variant = 'primary',
  loading = false, disabled = false,
  style, textStyle, leftIcon, size = 'lg',
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97, useNativeDriver: true,
      speed: 50, bounciness: 0,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1, useNativeDriver: true,
      speed: 50, bounciness: 5,
    }).start();
  };

  const isDisabled = disabled || loading;

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={isDisabled}
        style={[
          styles.base,
          styles[variant],
          styles[`size_${size}`],
          isDisabled && styles.disabled,
          isDisabled && styles[`${variant}_disabled`],
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator
            size="small"
            color={variant === 'primary' || variant === 'danger'
              ? Colors.white
              : Colors.primary
            }
          />
        ) : (
          <View style={styles.inner}>
            {leftIcon && <View style={styles.leftIcon}>{leftIcon}</View>}
            <Text style={[
              styles.text,
              styles[`text_${variant}`],
              textStyle,
            ]}>
              {title}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  base: {
    alignItems:     'center',
    justifyContent: 'center',
    borderRadius:   Radius.lg,
    borderWidth:    1.5,
    borderColor:    'transparent',
  },
  inner: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing[2],
  },
  leftIcon: {
    marginRight: Spacing[1],
  },

  // ── Sizes ──────────────────────────────────────────────────────────────────
  size_sm: { height: 40, paddingHorizontal: Spacing[4]  },
  size_md: { height: 48, paddingHorizontal: Spacing[5]  },
  size_lg: { height: 56, paddingHorizontal: Spacing[6]  },

  // ── Variants ───────────────────────────────────────────────────────────────
  primary: {
    backgroundColor: Colors.primary,
    borderColor:     Colors.primary,
  },
  secondary: {
    backgroundColor: Colors.white,
    borderColor:     Colors.gray200,
  },
  ghost: {
    backgroundColor: 'transparent',
    borderColor:     'transparent',
  },
  danger: {
    backgroundColor: Colors.error,
    borderColor:     Colors.error,
  },

  // ── Disabled ───────────────────────────────────────────────────────────────
  disabled: { opacity: 0.5 },
  primary_disabled:   {},
  secondary_disabled: {},
  ghost_disabled:     {},
  danger_disabled:    {},

  // ── Text ───────────────────────────────────────────────────────────────────
  text: {
    fontSize:   FontSize.base,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  text_primary:   { color: Colors.white },
  text_secondary: { color: Colors.inkMid },
  text_ghost:     { color: Colors.primary },
  text_danger:    { color: Colors.white },
});

export default Button;
