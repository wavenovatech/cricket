// Section title with an optional "See all" action.
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/lib/theme';

export function SectionHeader({ title, action, onAction, light }: { title: string; action?: string; onAction?: () => void; light?: boolean }) {
  return (
    <View style={styles.row}>
      <View style={styles.titleRow}>
        <View style={styles.bar} />
        <Text style={[styles.title, light && { color: colors.white }]}>{title}</Text>
      </View>
      {!!action && (
        <Pressable onPress={onAction} hitSlop={8} style={styles.action}>
          <Text style={styles.actionText}>{action}</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.green600} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bar: { width: 4, height: 18, borderRadius: 2, backgroundColor: colors.green500 },
  title: { fontFamily: fonts.display, fontSize: 20, color: colors.navy900, textTransform: 'uppercase', letterSpacing: 0.4 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  actionText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.green600 },
});
