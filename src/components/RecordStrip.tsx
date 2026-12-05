// Played / won / lost / tied / no result / points strip on a navy background.
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius } from '@/lib/theme';

export type Record5 = { played: number; won: number; lost: number; tied: number; no_result: number; points: number };

export function RecordStrip({ record }: { record: Record5 }) {
  const items: [string, number][] = [['P', record.played], ['W', record.won], ['L', record.lost], ['T', record.tied], ['NR', record.no_result], ['Pts', record.points]];
  return (
    <View style={styles.record}>
      {items.map(([k, v]) => (
        <View key={k} style={styles.recItem}>
          <Text style={[styles.recValue, k === 'Pts' && { color: colors.green500 }]}>{v}</Text>
          <Text style={styles.recLabel}>{k}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  record: { flexDirection: 'row', backgroundColor: colors.navy800, borderRadius: radius.md, paddingVertical: 10, alignSelf: 'stretch', marginTop: 6 },
  recItem: { flex: 1, alignItems: 'center' },
  recValue: { color: colors.white, fontFamily: fonts.display, fontSize: 22 },
  recLabel: { color: colors.grey500, fontFamily: fonts.semibold, fontSize: 11 },
});
