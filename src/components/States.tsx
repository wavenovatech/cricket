// Empty, error and loading (skeleton) states.
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts, radius } from '@/lib/theme';
import { Button } from './ui';

export function EmptyState({ icon = 'albums-outline', title, message, action, onAction }: {
  icon?: keyof typeof Ionicons.glyphMap; title: string; message?: string; action?: string; onAction?: () => void;
}) {
  return (
    <View style={styles.wrap}>
      <View style={styles.iconWrap}><Ionicons name={icon} size={30} color={colors.grey500} /></View>
      <Text style={styles.title}>{title}</Text>
      {!!message && <Text style={styles.msg}>{message}</Text>}
      {!!action && <Button title={action} onPress={onAction} small style={{ marginTop: 12 }} />}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message?: string | null; onRetry?: () => void }) {
  return (
    <View style={styles.wrap}>
      <View style={[styles.iconWrap, { backgroundColor: colors.red50 }]}>
        <Ionicons name="cloud-offline-outline" size={30} color={colors.red600} />
      </View>
      <Text style={styles.title}>Could not load this</Text>
      <Text style={styles.msg}>{message || 'Something went wrong.'}</Text>
      {onRetry && <Button title="Try again" icon="refresh" onPress={onRetry} small variant="navy" style={{ marginTop: 12 }} />}
    </View>
  );
}

export function Skeleton({ height = 16, width = '100%', style }: { height?: number; width?: DimensionValue; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 650, useNativeDriver: true }),
      Animated.timing(v, { toValue: 0.5, duration: 650, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [v]);
  return <Animated.View style={[{ height, width, borderRadius: 6, backgroundColor: colors.grey200, opacity: v }, style]} />;
}

/** A column of card-shaped skeletons. */
export function SkeletonList({ count = 4, height = 110 }: { count?: number; height?: number }) {
  return (
    <View style={{ padding: 16, gap: 12 }}>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={styles.skelCard}>
          <Skeleton width="40%" height={12} />
          <Skeleton height={Math.max(20, height - 60)} style={{ marginTop: 12 }} />
          <Skeleton width="60%" height={12} style={{ marginTop: 12 }} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', padding: 32, gap: 6 },
  iconWrap: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.grey100, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  title: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text, textAlign: 'center' },
  msg: { fontFamily: fonts.text, fontSize: 14, color: colors.muted, textAlign: 'center' },
  skelCard: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 14 },
});
