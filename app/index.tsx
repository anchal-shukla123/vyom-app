import { Redirect } from 'expo-router';

// The root _layout AuthGuard handles all redirection.
// This file just satisfies Expo Router's requirement for an index route.
export default function Index() {
  return <Redirect href="/(auth)/login" />;
}
