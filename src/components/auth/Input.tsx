import React, { useRef, useState, forwardRef, useImperativeHandle } from 'react';
import {
  View, Text, TextInput, TextInputProps,
  StyleSheet, TouchableOpacity, Animated,
} from 'react-native';
import { Colors, FontSize, Spacing, Radius } from '@/constants';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  label?:      string;
  error?:      string;
  hint?:       string;
  isPassword?: boolean;
  leftIcon?:   React.ReactNode;
  rightIcon?:  React.ReactNode;
  containerStyle?: object;
}

const Input = forwardRef<TextInput, InputProps>(({
  label,
  error,
  hint,
  isPassword = false,
  leftIcon,
  rightIcon,
  containerStyle,
  value,
  onFocus,
  onBlur,
  ...rest
}, ref) => {
  const inputRef  = useRef<TextInput>(null);
  const [focused, setFocused]   = useState(false);
  const [visible, setVisible]   = useState(false);
  const borderAnim = useRef(new Animated.Value(0)).current;

  useImperativeHandle(ref, () => inputRef.current!);

  const animate = (toValue: number) => {
    Animated.timing(borderAnim, {
      toValue,
      duration: 180,
      useNativeDriver: false,
    }).start();
  };

  const handleFocus = (e: any) => {
    setFocused(true);
    animate(1);
    onFocus?.(e);
  };

  const handleBlur = (e: any) => {
    setFocused(false);
    animate(0);
    onBlur?.(e);
  };

  const borderColor = borderAnim.interpolate({
    inputRange:  [0, 1],
    outputRange: [error ? Colors.error : Colors.gray200, error ? Colors.error : Colors.primary],
  });

  const hasContent = Boolean(value);

  return (
    <View style={[styles.container, containerStyle]}>
      {label && (
        <Text style={[
          styles.label,
          focused && styles.labelFocused,
          error   && styles.labelError,
        ]}>
          {label}
        </Text>
      )}

      <Animated.View style={[
        styles.inputWrapper,
        { borderColor },
        focused && styles.inputWrapperFocused,
        error   && styles.inputWrapperError,
      ]}>
        {leftIcon && (
          <View style={styles.leftIcon}>{leftIcon}</View>
        )}

        <TextInput
          ref={inputRef}
          style={[
            styles.input,
            leftIcon  && styles.inputWithLeft,
            (rightIcon || isPassword) && styles.inputWithRight,
          ]}
          placeholderTextColor={Colors.gray400}
          secureTextEntry={isPassword && !visible}
          onFocus={handleFocus}
          onBlur={handleBlur}
          value={value}
          selectionColor={Colors.primary}
          {...rest}
        />

        {isPassword && (
          <TouchableOpacity
            style={styles.rightIcon}
            onPress={() => setVisible(v => !v)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.eyeIcon}>{visible ? '🙈' : '👁️'}</Text>
          </TouchableOpacity>
        )}

        {!isPassword && rightIcon && (
          <View style={styles.rightIcon}>{rightIcon}</View>
        )}
      </Animated.View>

      {(error || hint) && (
        <Text style={[styles.helper, error && styles.helperError]}>
          {error || hint}
        </Text>
      )}
    </View>
  );
});

Input.displayName = 'Input';

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing[5],
  },
  label: {
    fontSize:     FontSize.sm,
    fontWeight:   '600',
    color:        Colors.inkLight,
    marginBottom: Spacing[1.5],
    letterSpacing: 0.1,
  },
  labelFocused: {
    color: Colors.primary,
  },
  labelError: {
    color: Colors.error,
  },
  inputWrapper: {
    flexDirection:   'row',
    alignItems:      'center',
    borderWidth:     1.5,
    borderColor:     Colors.gray200,
    borderRadius:    Radius.lg,
    backgroundColor: Colors.white,
    minHeight:       52,
  },
  inputWrapperFocused: {
    backgroundColor: Colors.white,
  },
  inputWrapperError: {
    backgroundColor: Colors.errorBg,
  },
  input: {
    flex:            1,
    paddingHorizontal: Spacing[4],
    paddingVertical:  Spacing[3],
    fontSize:        FontSize.base,
    color:           Colors.textPrimary,
    fontWeight:      '400',
  },
  inputWithLeft: {
    paddingLeft: Spacing[1],
  },
  inputWithRight: {
    paddingRight: Spacing[1],
  },
  leftIcon: {
    paddingLeft:  Spacing[4],
    paddingRight: Spacing[1],
    opacity:      0.5,
  },
  rightIcon: {
    paddingRight: Spacing[4],
    paddingLeft:  Spacing[1],
  },
  eyeIcon: {
    fontSize: 16,
  },
  helper: {
    fontSize:   FontSize.xs,
    color:      Colors.textTertiary,
    marginTop:  Spacing[1],
    marginLeft: Spacing[1],
  },
  helperError: {
    color: Colors.error,
  },
});

export default Input;
