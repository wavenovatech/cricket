// Navy header for the tab screens, with the notifications bell.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { colors, fonts } from '@/lib/theme';

export function NotificationBell() {
  const { user, unread } = useAuth();
  return (
    <Pressable
      hitSlop={10}
      accessibilityLabel="Notifications"
      onPress={() => router.push(user ? '/notifications' : '/auth/login')}
      style={styles.bell}>
      <Ionicons name="notifications-outline" size={22} color={colors.white} />
      {unread > 0 && (
        <View style={styles.dot}>
          <Text style={styles.dotText}>{unread > 99 ? '99+' : unread}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function TabHeader({ title, subtitle, children, right }: { title: string; subtitle?: string; children?: React.ReactNode; right?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 10 }]}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          {!!subtitle && <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>}
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
        </View>
        {right}
        <NotificationBell />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.navy900, paddingHorizontal: 16, paddingBottom: 14, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  subtitle: { color: colors.green500, fontFamily: fonts.semibold, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.8 },
  title: { color: colors.white, fontFamily: fonts.display, fontSize: 28, textTransform: 'uppercase', letterSpacing: 0.4 },
  bell: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  dot: {
    position: 'absolute', top: 4, right: 2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.live,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 2, borderColor: colors.navy900,
  },
  dotText: { color: colors.white, fontFamily: fonts.bold, fontSize: 9 },
});
