
import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView, Animated,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';

import Input  from '@/components/auth/Input';
import Button from '@/components/auth/Button';
import { Colors, FontSize, Spacing, Radius, Shadow } from '@/constants';
import authService from '@/services/api/authService';
import {
  isValidEmail, validatePassword,
  getPasswordStrength, getApiErrorMessage,
} from '@/utils/validation';

type Step = 'email' | 'sent' | 'reset' | 'success';

// Deep-link params if coming from reset email
const ForgotPasswordScreen: React.FC = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{ userId?: string; token?: string }>();

  // If deep-link params exist, jump straight to reset step
  const [step,       setStep]       = useState<Step>(
    params.userId && params.token ? 'reset' : 'email'
  );
  const [email,      setEmail]      = useState('');
  const [emailErr,   setEmailErr]   = useState('');
  const [loading,    setLoading]    = useState(false);

  // Reset step state
  const [newPw,      setNewPw]      = useState('');
  const [confirmPw,  setConfirmPw]  = useState('');
  const [newPwErr,   setNewPwErr]   = useState('');
  const [confirmErr, setConfirmErr] = useState('');

  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  const animateIn = () => {
    fadeAnim.setValue(0);
    slideAnim.setValue(20);
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 350, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, speed: 16, bounciness: 3, useNativeDriver: true }),
    ]).start();
  };

  useEffect(() => { animateIn(); }, [step]);

  const pwStrength = getPasswordStrength(newPw);

  // ─── STEP 1: Request reset ─────────────────────────────────────────────────
  const handleRequestReset = async () => {
    if (!email.trim()) {
      setEmailErr('Email is required.'); return;
    }
    if (!isValidEmail(email)) {
      setEmailErr('Enter a valid email address.'); return;
    }
    setEmailErr('');
    setLoading(true);
    try {
      await authService.forgotPassword({ email: email.trim().toLowerCase() });
      setStep('sent');
    } catch {
      // Always show "sent" — don't reveal if email exists
      setStep('sent');
    } finally {
      setLoading(false);
    }
  };

  // ─── STEP 3: Submit new password ──────────────────────────────────────────
  const handleResetPassword = async () => {
    const pwErr = validatePassword(newPw);
    if (pwErr) { setNewPwErr(pwErr); return; } else setNewPwErr('');
    if (!confirmPw) {
      setConfirmErr('Please confirm your password.'); return;
    }
    if (newPw !== confirmPw) {
      setConfirmErr('Passwords do not match.'); return;
    }
    setConfirmErr('');
    setLoading(true);
    try {
      await authService.resetPassword({
        userId:          params.userId!,
        token:           params.token!,
        newPassword:     newPw,
        confirmPassword: confirmPw,
      });
      setStep('success');
    } catch (err) {
      setNewPwErr(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  const renderStep = () => {
    switch (step) {

      // ── Email entry ─────────────────────────────────────────────────────
      case 'email':
        return (
          <>
            <View style={styles.iconWrap}>
              <Text style={styles.icon}>🔐</Text>
            </View>
            <Text style={styles.title}>Forgot password?</Text>
            <Text style={styles.subtitle}>
              Enter the email associated with your account.
              We'll send you a secure reset link.
            </Text>
            <Input
              label="Email address"
              placeholder="you@email.com"
              value={email}
              onChangeText={(t) => { setEmail(t); setEmailErr(''); }}
              error={emailErr}
              keyboardType="email-address"
              autoCapitalize="none"
              autoFocus
              returnKeyType="send"
              onSubmitEditing={handleRequestReset}
            />
            <Button
              title="Send Reset Link"
              onPress={handleRequestReset}
              loading={loading}
            />
          </>
        );

      // ── Email sent confirmation ──────────────────────────────────────────
      case 'sent':
        return (
          <>
            <View style={[styles.iconWrap, styles.iconWrapSuccess]}>
              <Text style={styles.icon}>✉️</Text>
            </View>
            <Text style={styles.title}>Check your inbox</Text>
            <Text style={styles.subtitle}>
              If <Text style={styles.highlight}>{email || 'your email'}</Text> is
              registered, you'll receive a password reset link shortly.
            </Text>

            <View style={styles.stepsBox}>
              {[
                { num: '1', text: 'Open the email from Vyom' },
                { num: '2', text: 'Tap the "Reset Password" button' },
                { num: '3', text: 'Set your new password' },
              ].map((s) => (
                <View key={s.num} style={styles.stepRow}>
                  <View style={styles.stepNum}><Text style={styles.stepNumText}>{s.num}</Text></View>
                  <Text style={styles.stepText}>{s.text}</Text>
                </View>
              ))}
            </View>

            <Button
              title="Back to Login"
              onPress={() => router.push('/(auth)/login')}
              style={{ marginBottom: Spacing[4] }}
            />
            <Button
              title="Try different email"
              variant="secondary"
              onPress={() => { setStep('email'); setEmail(''); }}
            />

            <Text style={styles.spamNote}>
              💡 Don't see the email? Check your spam folder.
            </Text>
          </>
        );

      // ── New password form ────────────────────────────────────────────────
      case 'reset':
        return (
          <>
            <View style={styles.iconWrap}>
              <Text style={styles.icon}>🔑</Text>
            </View>
            <Text style={styles.title}>Set new password</Text>
            <Text style={styles.subtitle}>
              Choose a strong password you haven't used before.
            </Text>

            <Input
              label="New password"
              placeholder="Min. 8 characters"
              value={newPw}
              onChangeText={(t) => { setNewPw(t); setNewPwErr(''); }}
              error={newPwErr}
              isPassword
              autoFocus
            />

            {newPw.length > 0 && (
              <View style={styles.strengthRow}>
                {[1,2,3,4,5].map((i) => (
                  <View
                    key={i}
                    style={[
                      styles.strengthBar,
                      { backgroundColor: i <= pwStrength.score ? pwStrength.color : Colors.gray200 },
                    ]}
                  />
                ))}
                <Text style={[styles.strengthLabel, { color: pwStrength.color }]}>
                  {pwStrength.label}
                </Text>
              </View>
            )}

            <Input
              label="Confirm new password"
              placeholder="Repeat your password"
              value={confirmPw}
              onChangeText={(t) => { setConfirmPw(t); setConfirmErr(''); }}
              error={confirmErr}
              isPassword
              returnKeyType="done"
              onSubmitEditing={handleResetPassword}
            />

            {/* Requirements */}
            <View style={styles.requirementsBox}>
              {[
                { rule: /.{8,}/,           label: 'At least 8 characters' },
                { rule: /[A-Z]/,           label: 'One uppercase letter' },
                { rule: /[0-9]/,           label: 'One number' },
                { rule: /[!@#$%^&*()?]/,  label: 'One special character' },
              ].map((r) => (
                <View key={r.label} style={styles.ruleRow}>
                  <Text style={[styles.ruleDot, r.rule.test(newPw) && styles.ruleDotMet]}>
                    {r.rule.test(newPw) ? '✓' : '○'}
                  </Text>
                  <Text style={[styles.ruleText, r.rule.test(newPw) && styles.ruleTextMet]}>
                    {r.label}
                  </Text>
                </View>
              ))}
            </View>

            <Button
              title="Reset Password"
              onPress={handleResetPassword}
              loading={loading}
              disabled={pwStrength.score < 3}
            />
          </>
        );

      // ── Success ──────────────────────────────────────────────────────────
      case 'success':
        return (
          <>
            <View style={[styles.iconWrap, styles.iconWrapSuccess]}>
              <Text style={styles.icon}>🎉</Text>
            </View>
            <Text style={styles.title}>Password reset!</Text>
            <Text style={styles.subtitle}>
              Your password has been updated successfully.
              You can now sign in with your new password.
            </Text>
            <Button
              title="Sign In"
              onPress={() => router.replace('/(auth)/login')}
            />
          </>
        );
    }
  };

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
          {/* Back button — hide on success */}
          {step !== 'success' && (
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => step === 'email' ? router.back() : setStep('email')}
            >
              <Text style={styles.backText}>← Back</Text>
            </TouchableOpacity>
          )}

          {/* Progress dots */}
          <View style={styles.progressRow}>
            {(['email','sent','reset','success'] as Step[]).map((s, i) => (
              <View
                key={s}
                style={[
                  styles.progressDot,
                  step === s && styles.progressDotActive,
                  ['sent','reset','success'].indexOf(step) >= i && styles.progressDotDone,
                ]}
              />
            ))}
          </View>

          {/* Card */}
          <Animated.View style={[styles.card, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            {renderStep()}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe:  { flex: 1, backgroundColor: Colors.gray50 },
  kav:   { flex: 1 },
  scroll: {
    flexGrow:          1,
    paddingHorizontal: Spacing[5],
    paddingTop:        Spacing[4],
    paddingBottom:     Spacing[10],
  },
  blob: {
    position:        'absolute',
    top:             -60,
    right:           -80,
    width:           200,
    height:          200,
    borderRadius:    100,
    backgroundColor: Colors.primaryBg,
    opacity:         0.6,
  },
  backBtn: {
    alignSelf:    'flex-start',
    padding:      Spacing[1],
    marginBottom: Spacing[3],
  },
  backText: { fontSize: FontSize.sm, color: Colors.primary, fontWeight: '600' },

  progressRow: {
    flexDirection:  'row',
    justifyContent: 'center',
    gap:            Spacing[2],
    marginBottom:   Spacing[6],
  },
  progressDot: {
    width:           8,
    height:          8,
    borderRadius:    4,
    backgroundColor: Colors.gray200,
  },
  progressDotActive: { backgroundColor: Colors.primary, width: 24 },
  progressDotDone:   { backgroundColor: Colors.primaryLight },

  card: {
    backgroundColor: Colors.white,
    borderRadius:    Radius['2xl'],
    padding:         Spacing[7],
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
    alignSelf:       'center',
  },
  iconWrapSuccess: { backgroundColor: Colors.successBg },
  icon: { fontSize: 32 },

  title: {
    fontSize:     FontSize['2xl'],
    fontWeight:   '800',
    color:        Colors.textPrimary,
    marginBottom: Spacing[2],
    letterSpacing: -0.3,
    textAlign:    'center',
  },
  subtitle: {
    fontSize:     FontSize.base,
    color:        Colors.textSecondary,
    lineHeight:   22,
    textAlign:    'center',
    marginBottom: Spacing[6],
  },
  highlight: { fontWeight: '700', color: Colors.ink },

  // Steps box (sent screen)
  stepsBox: {
    backgroundColor: Colors.gray50,
    borderRadius:    Radius.lg,
    padding:         Spacing[5],
    marginBottom:    Spacing[6],
    gap:             Spacing[3],
  },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing[3] },
  stepNum: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: Colors.primaryBg,
    alignItems: 'center', justifyContent: 'center',
  },
  stepNumText: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.primary },
  stepText:    { fontSize: FontSize.sm, color: Colors.textSecondary, flex: 1 },

  spamNote: {
    fontSize:   FontSize.xs,
    color:      Colors.textTertiary,
    textAlign:  'center',
    marginTop:  Spacing[5],
  },

  // Strength bar
  strengthRow: {
    flexDirection:  'row',
    alignItems:     'center',
    gap:            Spacing[1],
    marginTop:      -Spacing[3],
    marginBottom:   Spacing[3],
  },
  strengthBar:   { flex: 1, height: 4, borderRadius: 2 },
  strengthLabel: { fontSize: FontSize.xs, fontWeight: '600', minWidth: 40 },

  // Requirements
  requirementsBox: {
    backgroundColor: Colors.gray50,
    borderRadius:    Radius.lg,
    padding:         Spacing[4],
    marginBottom:    Spacing[5],
    gap:             Spacing[2],
  },
  ruleRow:     { flexDirection: 'row', alignItems: 'center', gap: Spacing[2] },
  ruleDot:     { fontSize: FontSize.sm, color: Colors.gray400, width: 16, textAlign: 'center' },
  ruleDotMet:  { color: Colors.success },
  ruleText:    { fontSize: FontSize.xs, color: Colors.textTertiary },
  ruleTextMet: { color: Colors.success, fontWeight: '600' },
});

export default ForgotPasswordScreen;
