import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import { Colors, FontSize, Spacing } from '@/constants';

export default function OAuthRedirectScreen() {
  useEffect(() => {
    WebBrowser.maybeCompleteAuthSession();
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <ActivityIndicator size="large" color={Colors.primary} />
      <Text style={styles.title}>Completing sign-in…</Text>
      <Text style={styles.subtitle}>You can close this screen if nothing happens in a moment.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing[6],
  },
  title: {
    marginTop: Spacing[5],
    fontSize: FontSize.xl,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  subtitle: {
    marginTop: Spacing[2],
    textAlign: 'center',
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
});
