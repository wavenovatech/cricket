// Navigation helpers shared by screens.
import { router } from 'expo-router';
import { Alert } from 'react-native';

/**
 * Leave the auth screens after a successful login.
 * `depth` = how many auth screens are stacked (login = 1, login → register = 2).
 */
export function finishAuth(depth = 1) {
  if (!router.canGoBack()) {
    router.replace('/profile');
    return;
  }
  try {
    router.dismiss(depth);
  } catch {
    router.back();
  }
}

/** Ask a guest to log in before an action that needs an account. Returns true when logged in. */
export function requireLogin(loggedIn: boolean, what = 'do this'): boolean {
  if (loggedIn) return true;
  Alert.alert('Log in needed', `Please log in to ${what}.`, [
    { text: 'Not now', style: 'cancel' },
    { text: 'Log in', onPress: () => router.push('/auth/login') },
  ]);
  return false;
}
