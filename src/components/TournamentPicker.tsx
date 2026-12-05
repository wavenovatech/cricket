// Header button that switches the tournament the whole app shows. Hidden when there is only one.
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTournament } from '@/lib/tournament';
import { colors, fonts, radius } from '@/lib/theme';

export function TournamentPicker() {
  const { tid, tournaments, select } = useTournament();
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  if (tournaments.length < 2) return null;

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Switch tournament"
        hitSlop={8}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.trigger, pressed && { opacity: 0.7 }]}>
        <Ionicons name="trophy-outline" size={16} color={colors.white} />
        <Text style={styles.triggerText}>Switch</Text>
        <Ionicons name="chevron-down" size={14} color={colors.white} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]} onPress={() => {}}>
            <Text style={styles.sheetTitle}>Choose tournament</Text>
            <FlatList
              data={tournaments}
              keyExtractor={(t) => String(t.id)}
              renderItem={({ item }) => {
                const active = item.id === tid;
                return (
                  <Pressable
                    onPress={() => {
                      select(item.id);
                      setOpen(false);
                    }}
                    style={({ pressed }) => [styles.item, active && styles.itemActive, pressed && { opacity: 0.8 }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemName}>{item.name}</Text>
                      <Text style={styles.itemMeta}>
                        {[item.edition, item.year].filter(Boolean).join(' · ')}{item.is_active ? '' : ' · Inactive'}
                      </Text>
                    </View>
                    {active && <Ionicons name="checkmark-circle" size={22} color={colors.green600} />}
                  </Pressable>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, marginRight: 8,
    borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', backgroundColor: 'rgba(255,255,255,0.08)',
  },
  triggerText: { color: colors.white, fontFamily: fonts.semibold, fontSize: 12 },
  backdrop: { flex: 1, backgroundColor: 'rgba(6,13,34,0.55)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, paddingTop: 18, paddingHorizontal: 16, maxHeight: '70%' },
  sheetTitle: { fontFamily: fonts.display, fontSize: 22, color: colors.navy900, marginBottom: 10, textTransform: 'uppercase' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: colors.grey200, marginBottom: 8 },
  itemActive: { borderColor: colors.green600, backgroundColor: colors.green50 },
  itemName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  itemMeta: { fontFamily: fonts.text, fontSize: 12, color: colors.muted, marginTop: 2 },
});
