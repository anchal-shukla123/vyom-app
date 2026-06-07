import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  KeyboardAvoidingView, Platform, Alert, TextInput, Animated,
  NativeModules, TurboModuleRegistry,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ResponseType } from 'expo-auth-session';
import * as ExpoGoogle from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';

import Input        from '@/components/auth/Input';
import Button       from '@/components/auth/Button';
import SocialButton from '@/components/auth/SocialButton';
import {
  Colors, FontSize, Spacing, Radius, Shadow,
  GOOGLE_EXPO_CLIENT_ID, GOOGLE_IOS_CLIENT_ID,
} from '@/constants';
import { useAuthStore } from '@/store/authStore';
import { isValidEmail, getApiErrorMessage, getApiErrorData } from '@/utils/validation';

WebBrowser.maybeCompleteAuthSession();

type GoogleSignInModule = typeof import('@react-native-google-signin/google-signin');

const GOOGLE_SIGN_IN_NATIVE_MODULE = 'RNGoogleSignin';
const GOOGLE_SIGN_IN_ANDROID_SETUP_MESSAGE =
  'Android Google Sign-In is not configured for this app signing key. In Google Cloud Console, update the Android OAuth client for package com.vyom.app with the SHA-1 fingerprint of the APK you installed. For the checked-in local debug keystore, SHA-1 is 5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25. If this app was built by EAS, use the SHA-1 from EAS Android credentials instead, then rebuild/reinstall the app.';

const isNativeGoogleSignInAvailable = (): boolean => {
  if (Platform.OS === 'web') return false;

  try {
    return Boolean(
      TurboModuleRegistry.get(GOOGLE_SIGN_IN_NATIVE_MODULE) ||
      NativeModules[GOOGLE_SIGN_IN_NATIVE_MODULE]
    );
  } catch {
    return false;
  }
};

const configureNativeGoogleSignIn = async (): Promise<GoogleSignInModule | null> => {
  if (!isNativeGoogleSignInAvailable()) return null;

  const googleSignIn = await import('@react-native-google-signin/google-signin');
  googleSignIn.GoogleSignin.configure({
    webClientId: GOOGLE_EXPO_CLIENT_ID,
    iosClientId: GOOGLE_IOS_CLIENT_ID,
    offlineAccess: false,
  });
  return googleSignIn;
};

const LoginScreen: React.FC = () => {
  const router             = useRouter();
  const loginAction        = useAuthStore((s) => s.loginAction);
  const googleLoginAction  = useAuthStore((s) => s.googleLoginAction);
  const isLoading          = useAuthStore((s) => s.isLoading);

  const [email,      setEmail]      = useState('');
  const [password,   setPassword]   = useState('');
  const [emailErr,   setEmailErr]   = useState('');
  const [passwordErr,setPasswordErr]= useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const isWeb = Platform.OS === 'web';
  const isExpoGo = Constants.executionEnvironment === 'storeClient';
  const googleWebRedirectUri = isWeb && typeof window !== 'undefined' ? window.location.origin : undefined;

  const passwordRef = useRef<TextInput>(null);
  const fadeAnim    = useRef(new Animated.Value(0)).current;
  const slideAnim   = useRef(new Animated.Value(24)).current;

  // ── Entrance animation ─────────────────────────────────────────────────────
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 400, delay: 100, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, speed: 14, bounciness: 4, delay: 100, useNativeDriver: true }),
    ]).start();
  }, []);

  // ── Google OAuth ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isWeb && !isExpoGo) {
      configureNativeGoogleSignIn().catch(() => {
        // Native Google Sign-In is available only after rebuilding the development/standalone app.
      });
    }
  }, [isExpoGo, isWeb]);

  const [request, response, promptAsync] = ExpoGoogle.useAuthRequest({
    clientId: GOOGLE_EXPO_CLIENT_ID,
    webClientId: GOOGLE_EXPO_CLIENT_ID,
    redirectUri: googleWebRedirectUri,
    responseType: ResponseType.IdToken,
    usePKCE: false,
    selectAccount: true,
  });

  useEffect(() => {
    if (!isWeb) return;

    if (response?.type === 'success') {
      const idToken = response.params.id_token || response.authentication?.idToken;
      if (idToken) handleGoogleToken(idToken);
      else {
        setGoogleLoading(false);
        Alert.alert('Google Sign-In Failed', 'Google did not return an ID token.');
      }
    } else if (response?.type === 'error') {
      setGoogleLoading(false);
      Alert.alert('Google Sign-In Failed', response.error?.message || 'Google returned an authentication error.');
    }
  }, [isWeb, response]);

  const handleGoogleToken = async (idToken: string) => {
    setGoogleLoading(true);
    try {
      await googleLoginAction(idToken);
      router.replace('/(tabs)');
    } catch (err) {
      Alert.alert('Google Sign-In Failed', getApiErrorMessage(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleGooglePress = async () => {
    if (isWeb) {
      if (!request) {
        Alert.alert('Google Sign-In', 'Google sign-in is still loading. Please try again.');
        return;
      }

      setGoogleLoading(true);
      const result = await promptAsync();
      if (result.type !== 'success') {
        setGoogleLoading(false);
      }
      return;
    }

    if (isExpoGo) {
      Alert.alert(
        'Google Sign-In Requires a Development Build',
        'Native Google Sign-In does not run inside Expo Go. Please open Vyom in a development build or standalone app.'
      );
      return;
    }

    setGoogleLoading(true);
    let googleSignIn: GoogleSignInModule | null = null;
    try {
      googleSignIn = await configureNativeGoogleSignIn();
      if (!googleSignIn) {
        Alert.alert(
          'Google Sign-In Requires a Rebuild',
          'Please rebuild and reopen the development app after installing the Google Sign-In native package.'
        );
        return;
      }

      if (Platform.OS === 'android') {
        await googleSignIn.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      }

      const result = await googleSignIn.GoogleSignin.signIn();
      if (result.type === 'cancelled') {
        setGoogleLoading(false);
        return;
      }

      const idToken = result.data.idToken;
      if (!idToken) {
        setGoogleLoading(false);
        Alert.alert('Google Sign-In Failed', 'Google did not return an ID token.');
        return;
      }

      await handleGoogleToken(idToken);
    } catch (err) {
      setGoogleLoading(false);
      const code = typeof err === 'object' && err && 'code' in err ? String(err.code) : '';
      if (googleSignIn && code === googleSignIn.statusCodes.SIGN_IN_CANCELLED) return;
      if (googleSignIn && code === googleSignIn.statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        Alert.alert('Google Sign-In Failed', 'Google Play Services is unavailable or needs to be updated.');
        return;
      }
      if (Platform.OS === 'android' && (code === '10' || code === 'DEVELOPER_ERROR' || String(err).includes('DEVELOPER_ERROR'))) {
        Alert.alert('Google Sign-In Setup Required', GOOGLE_SIGN_IN_ANDROID_SETUP_MESSAGE);
        return;
      }
      if (String(err).includes('RNGoogleSignin')) {
        Alert.alert(
          'Google Sign-In Requires a Rebuild',
          'Please rebuild and reopen the development app after installing the Google Sign-In native package.'
        );
        return;
      }
      Alert.alert('Google Sign-In Failed', getApiErrorMessage(err));
    }
  };

  // ── Validation ─────────────────────────────────────────────────────────────
  const validate = (): boolean => {
    let ok = true;
    if (!email.trim()) {
      setEmailErr('Email is required.'); ok = false;
    } else if (!isValidEmail(email)) {
      setEmailErr('Enter a valid email address.'); ok = false;
    } else setEmailErr('');

    if (!password) {
      setPasswordErr('Password is required.'); ok = false;
    } else setPasswordErr('');

    return ok;
  };

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleLogin = async () => {
    if (!validate()) return;
    try {
      await loginAction(email.trim().toLowerCase(), password);
      router.replace('/(tabs)');
    } catch (err) {
      const message = getApiErrorMessage(err);
      const data    = getApiErrorData(err);

      if (data?.verificationRequired && data?.userId) {
        router.push({ pathname: '/email-verification', params: { userId: data.userId, email: email.trim() } });
        return;
      }
      Alert.alert('Login Failed', message);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      {/* Decorative blobs */}
      <View style={styles.blob1} />
      <View style={styles.blob2} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.kav}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ── Brand Header ─────────────────────────────────────────────── */}
          <Animated.View style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <View style={styles.logoRow}>
              <View style={styles.logoDot} />
              <Text style={styles.logoText}>vyom</Text>
            </View>
            <Text style={styles.tagline}>Your local marketplace</Text>
          </Animated.View>

          {/* ── Card ─────────────────────────────────────────────────────── */}
          <Animated.View style={[styles.card, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <Text style={styles.cardTitle}>Welcome back</Text>
            <Text style={styles.cardSub}>Sign in to continue</Text>

            {/* Google */}
            <SocialButton
              onPress={handleGooglePress}
              loading={googleLoading}
              disabled={isLoading || googleLoading || (isWeb && !request)}
            />

            {/* Divider */}
            <View style={styles.divider}>
              <View style={styles.divLine} />
              <Text style={styles.divText}>or sign in with email</Text>
              <View style={styles.divLine} />
            </View>

            {/* Fields */}
            <Input
              label="Email address"
              placeholder="you@gmail.com"
              value={email}
              onChangeText={(t) => { setEmail(t); setEmailErr(''); }}
              error={emailErr}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              autoFocus
            />

            <Input
              ref={passwordRef}
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChangeText={(t) => { setPassword(t); setPasswordErr(''); }}
              error={passwordErr}
              isPassword
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />

            <TouchableOpacity
              style={styles.forgotRow}
              onPress={() => router.push('/forgot-password')}
            >
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            <Button
              title="Sign In"
              onPress={handleLogin}
              loading={isLoading}
              style={styles.signInBtn}
            />
          </Animated.View>

          {/* ── Footer ───────────────────────────────────────────────────── */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Don't have an account?{' '}</Text>
            <TouchableOpacity onPress={() => router.push('/register')}>
              <Text style={styles.footerLink}>Create account</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const BLOB_SIZE = 280;

const styles = StyleSheet.create({
  safe:  { flex: 1, backgroundColor: Colors.gray50 },
  kav:   { flex: 1 },
  scroll: {
    flexGrow:         1,
    paddingHorizontal: Spacing[5],
    paddingTop:       Spacing[4],
    paddingBottom:    Spacing[10],
  },

  // Decorative blobs
  blob1: {
    position:        'absolute',
    top:             -80,
    right:           -80,
    width:           BLOB_SIZE,
    height:          BLOB_SIZE,
    borderRadius:    BLOB_SIZE / 2,
    backgroundColor: Colors.primaryBg,
    opacity:         0.8,
  },
  blob2: {
    position:        'absolute',
    bottom:          40,
    left:            -100,
    width:           BLOB_SIZE * 0.8,
    height:          BLOB_SIZE * 0.8,
    borderRadius:    BLOB_SIZE,
    backgroundColor: Colors.primaryBg,
    opacity:         0.5,
  },

  // Brand Header
  header: {
    alignItems:   'center',
    paddingTop:   Spacing[6],
    marginBottom: Spacing[8],
  },
  logoRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing[2],
  },
  logoDot: {
    width:           10,
    height:          10,
    borderRadius:    5,
    backgroundColor: Colors.primary,
  },
  logoText: {
    fontSize:      FontSize['4xl'],
    fontWeight:    '900',
    fontStyle:     'italic',
    color:         Colors.ink,
    letterSpacing: -1.5,
  },
  tagline: {
    fontSize:      FontSize.sm,
    color:         Colors.textTertiary,
    marginTop:     Spacing[1],
    letterSpacing: 0.3,
  },

  // Card
  card: {
    backgroundColor: Colors.white,
    borderRadius:    Radius['2xl'],
    padding:         Spacing[6],
    ...Shadow.lg,
  },
  cardTitle: {
    fontSize:     FontSize['2xl'],
    fontWeight:   '800',
    color:        Colors.textPrimary,
    marginBottom: Spacing[1],
    letterSpacing: -0.3,
  },
  cardSub: {
    fontSize:     FontSize.sm,
    color:        Colors.textTertiary,
    marginBottom: Spacing[6],
  },

  // Divider
  divider: {
    flexDirection:  'row',
    alignItems:     'center',
    gap:            Spacing[3],
    marginVertical: Spacing[5],
  },
  divLine:  { flex: 1, height: 1, backgroundColor: Colors.gray200 },
  divText:  { fontSize: FontSize.xs, color: Colors.textTertiary, fontWeight: '500' },

  // Forgot
  forgotRow: {
    alignSelf:    'flex-end',
    marginTop:    -Spacing[3],
    marginBottom: Spacing[5],
    padding:      Spacing[1],
  },
  forgotText: {
    fontSize:   FontSize.sm,
    color:      Colors.primary,
    fontWeight: '600',
  },
  signInBtn: { marginTop: Spacing[1] },

  // Footer
  footer: {
    flexDirection:  'row',
    justifyContent: 'center',
    marginTop:      Spacing[6],
  },
  footerText: { fontSize: FontSize.base, color: Colors.textSecondary },
  footerLink: { fontSize: FontSize.base, color: Colors.primary, fontWeight: '700' },
});

export default LoginScreen;
