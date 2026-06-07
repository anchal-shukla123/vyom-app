import React, { useMemo, useRef } from 'react';
import { View, TextInput, StyleSheet, Platform } from 'react-native';
import { Colors, Radius, Spacing, FontSize, Shadow } from '@/constants';

interface OtpInputProps {
  length?:   number;
  value:     string;
  onChange:  (value: string) => void;
  error?:    boolean;
}

const OtpInput: React.FC<OtpInputProps> = ({
  length  = 6,
  value,
  onChange,
  error   = false,
}) => {
  const inputRefs = useRef<(TextInput | null)[]>([]);

  const digits = useMemo(
    () => value.replace(/\D/g, '').split('').concat(Array(length).fill('')).slice(0, length),
    [length, value],
  );

  const emit = (nextDigits: string[]) => {
    onChange(nextDigits.join('').slice(0, length));
  };

  const handleChange = (text: string, index: number) => {
    const sanitized = text.replace(/[^0-9]/g, '');
    const newDigits = [...digits];

    if (!sanitized) {
      newDigits[index] = '';
      emit(newDigits);
      return;
    }

    sanitized
      .slice(0, length - index)
      .split('')
      .forEach((digit, offset) => {
        newDigits[index + offset] = digit;
      });

    emit(newDigits);

    const nextFocus = Math.min(index + sanitized.length, length - 1);
    if (nextFocus > index) {
      inputRefs.current[nextFocus]?.focus();
    } else if (index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace') {
      const newDigits = [...digits];
      if (newDigits[index]) {
        newDigits[index] = '';
        onChange(newDigits.join(''));
      } else if (index > 0) {
        newDigits[index - 1] = '';
        onChange(newDigits.join(''));
        inputRefs.current[index - 1]?.focus();
      }
    }
  };

  return (
    <View style={styles.container}>
      {digits.map((digit, index) => (
        <TextInput
          key={index}
          ref={(ref) => { inputRefs.current[index] = ref; }}
          style={[
            styles.box,
            digit       && styles.boxFilled,
            error       && styles.boxError,
          ]}
          value={digit}
          onChangeText={(text) => handleChange(text, index)}
          onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
          keyboardType="number-pad"
          maxLength={length}
          selectTextOnFocus
          caretHidden={Platform.OS === 'ios'}
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          textAlign="center"
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    gap:            Spacing[2],
  },
  box: {
    flex:            1,
    aspectRatio:     1,
    maxWidth:        52,
    textAlign:       'center',
    fontSize:        FontSize['2xl'],
    fontWeight:      '700',
    color:           Colors.textPrimary,
    borderWidth:     1.5,
    borderColor:     Colors.border,
    borderRadius:    Radius.md,
    backgroundColor: Colors.offWhite,
    ...Shadow.sm,
  },
  boxFilled: {
    borderColor:     Colors.primary,
    backgroundColor: Colors.primaryBg,
    color:           Colors.primary,
  },
  boxError: {
    borderColor:     Colors.error,
    backgroundColor: Colors.errorBg,
  },
});

export default OtpInput;
