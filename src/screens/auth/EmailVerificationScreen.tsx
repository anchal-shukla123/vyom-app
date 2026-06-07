import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  KeyboardAvoidingView, Platform, Alert,
  ScrollView, Animated,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';

import Button from '@/components/auth/Button';
import OtpInput from '@/components/auth/OtpInput';
import { Colors, FontSize, Spacing, Radius, Shadow } from '@/constants';
import { useAuthStore } from '@/store/authStore';
import authService from '@/services/api/authService';
import { getApiErrorMessage } from '@/utils/validation';

const CODE_LENGTH = 6;

const EmailVerificationScreen: React.FC = () => {
  const router    = useRouter();
  const { userId, email } = useLocalSearchParams<{ userId: string; email: string }>();

  const verifyEmailAction = useAuthStore((s) => s.verifyEmailAction);
  const isLoading         = useAuthStore((s) => s.isLoading);

  const [code,        setCode]        = useState('');
  const [codeError,   setCodeError]   = useState('');
  const [resending,   setResending]   = useState(false);
  const [countdown,   setCountdown]   = useState(30);
  const [canResend,   setCanResend]   = useState(false);

  const fadeAnim    = useRef(new Animated.Value(0)).current;
  const slideAnim   = useRef(new Animated.Value(24)).current;
  const shakeAnim   = useRef(new Animated.Value(0)).current;
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 400, delay: 80,  useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, speed: 14, bounciness: 4, delay: 80, useNativeDriver: true }),
    ]).start();
    startCountdown();

    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, []);

  const startCountdown = () => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    setCountdown(30);
    setCanResend(false);
    countdownRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          if (countdownRef.current) clearInterval(countdownRef.current);
          countdownRef.current = null;
          setCanResend(true);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  };

  const shakeError = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 8,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0,  duration: 60, useNativeDriver: true }),
    ]).start();
  };

  // ── Code box handlers ──────────────────────────────────────────────────────
  const handleCodeChange = (nextCode: string) => {
    setCode(nextCode);
    setCodeError('');

    if (nextCode.length === CODE_LENGTH && !isLoading) {
      handleVerify(nextCode);
    }
  };

  // ── Verify ─────────────────────────────────────────────────────────────────
  const handleVerify = async (codeStr?: string) => {
    const finalCode = codeStr || code;
    if (finalCode.length < CODE_LENGTH) {
      setCodeError('Please enter all 6 digits.');
      shakeError();
      return;
    }
    try {
      await verifyEmailAction(userId, finalCode);
      router.replace('/(tabs)');
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setCodeError(msg);
      shakeError();
      setCode('');
    }
  };

  // ── Resend ─────────────────────────────────────────────────────────────────
  const handleResend = async () => {
    if (!canResend) return;
    setResending(true);
    try {
      await authService.resendVerification(userId);
      setCode('');
      setCodeError('');
      startCountdown();
      Alert.alert('Code Sent', 'A new verification code has been sent to your email.');
    } catch (err) {
      Alert.alert('Error', getApiErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  const maskedEmail = email
    ? email.replace(/(.{2})[^@]+(@.+)/, '$1***$2')
    : '****@****.com';

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.blob} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.kav}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <Text style={styles.backText}>← Back</Text>
            </TouchableOpacity>
          </Animated.View>

          <Animated.View style={[styles.card, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            {/* Icon */}
            <View style={styles.iconWrap}>
              <Text style={styles.icon}>📬</Text>
            </View>

            <Text style={styles.title}>Check your email</Text>
            <Text style={styles.subtitle}>
              We sent a 6-digit code to
            </Text>
            <Text style={styles.emailText}>{maskedEmail}</Text>

            {/* Code boxes */}
            <Animated.View style={[styles.codeRow, { transform: [{ translateX: shakeAnim }] }]}>
              <OtpInput
                length={CODE_LENGTH}
                value={code}
                onChange={handleCodeChange}
                error={Boolean(codeError)}
              />
            </Animated.View>

            {codeError && (
              <Text style={styles.errorText}>{codeError}</Text>
            )}

            <Button
              title="Verify Email"
              onPress={() => handleVerify()}
              loading={isLoading}
              disabled={code.length < CODE_LENGTH}
              style={styles.verifyBtn}
            />

            {/* Resend */}
            <View style={styles.resendRow}>
              <Text style={styles.resendText}>Didn't receive it?{' '}</Text>
              {canResend ? (
                <TouchableOpacity onPress={handleResend} disabled={resending}>
                  <Text style={styles.resendLink}>
                    {resending ? 'Sending…' : 'Resend code'}
                  </Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.resendCountdown}>
                  Resend in {countdown}s
                </Text>
              )}
            </View>

            {/* Help text */}
            <View style={styles.helpBox}>
              <Text style={styles.helpText}>
                💡 Check your spam folder if you don't see it.
                The code expires in 24 hours.
              </Text>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: Colors.gray50 },
  kav:    { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing[5],
    paddingTop:        Spacing[4],
    paddingBottom:     Spacing[10],
  },
  blob: {
    position:        'absolute',
    top:             -80,
    right:           -60,
    width:           220,
    height:          220,
    borderRadius:    110,
    backgroundColor: Colors.primaryBg,
    opacity:         0.7,
  },
  header: { marginBottom: Spacing[4] },
  backBtn: { alignSelf: 'flex-start', padding: Spacing[1] },
  backText: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: '600' },

  card: {
    backgroundColor: Colors.white,
    borderRadius:    Radius['2xl'],
    padding:         Spacing[7],
    alignItems:      'center',
    ...Shadow.lg,
  },
  iconWrap: {
    width:           72,
    height:          72,
    borderRadius:    36,
    backgroundColor: Colors.primaryBg,
    alignItems:      'center',
    justifyContent:  'center',
    marginBottom:    Spacing[5],
  },
  icon: { fontSize: 32 },

  title: {
    fontSize:      FontSize['2xl'],
    fontWeight:    '800',
    color:         Colors.textPrimary,
    marginBottom:  Spacing[2],
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize:  FontSize.base,
    color:     Colors.textSecondary,
    textAlign: 'center',
  },
  emailText: {
    fontSize:     FontSize.base,
    fontWeight:   '700',
    color:        Colors.ink,
    marginBottom: Spacing[7],
  },

  // Code boxes
  codeRow: {
    flexDirection: 'row',
    gap:           Spacing[2],
    marginBottom:  Spacing[3],
  },
  errorText: {
    fontSize:     FontSize.sm,
    color:        Colors.error,
    marginBottom: Spacing[4],
    textAlign:    'center',
  },

  verifyBtn: {
    width:        '100%',
    marginTop:    Spacing[2],
    marginBottom: Spacing[5],
  },

  resendRow: {
    flexDirection: 'row',
    alignItems:    'center',
    marginBottom:  Spacing[5],
  },
  resendText:       { fontSize: FontSize.sm, color: Colors.textSecondary },
  resendLink:       { fontSize: FontSize.sm, color: Colors.primary, fontWeight: '700' },
  resendCountdown:  { fontSize: FontSize.sm, color: Colors.textTertiary, fontWeight: '600' },

  helpBox: {
    backgroundColor: Colors.gray100,
    borderRadius:    Radius.md,
    padding:         Spacing[4],
    width:           '100%',
  },
  helpText: {
    fontSize:  FontSize.xs,
    color:     Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
});

export default EmailVerificationScreen;
