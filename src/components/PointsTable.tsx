// Group standings: M W L (T NR) Pts NRR, qualifiers highlighted, optional recent form.
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { nrr } from '@/lib/format';
import { colors, fonts, radius, shadow } from '@/lib/theme';
import { TeamLogo } from './TeamLogo';

export type PointsRow = {
  position: number; team_id: number; name: string; short_name?: string | null; logo_url?: string | null;
  played: number; won: number; lost: number; tied: number; no_result: number; points: number; nrr: number; form?: string[];
};

export type StandingsTable = { group_id: number | null; group_name: string; rows: PointsRow[] };

/**
 * The API returns real groups, plus an "Unassigned" bucket for teams not yet drawn into a group,
 * or a single overall table (league / knockout without groups). Split them for display.
 */
export function splitTables(tables: StandingsTable[] = []) {
  const groups = tables.filter((t) => t.group_id != null);
  const unassigned = tables.find((t) => t.group_id == null && t.group_name === 'Unassigned')?.rows ?? [];
  const overall = tables.find((t) => t.group_id == null && t.group_name !== 'Unassigned') ?? null;
  /** Tables worth showing as standings: groups with teams, else the overall table. */
  const visible = groups.length ? groups.filter((g) => g.rows.length) : overall && overall.rows.length ? [overall] : [];
  return { groups, unassigned, overall, visible };
}

export function PointsTable({ title, rows, qualifiers = 0, compact, showForm }: {
  title?: string; rows: PointsRow[]; qualifiers?: number; compact?: boolean; showForm?: boolean;
}) {
  const anyTie = rows.some((r) => r.tied);
  const anyNr = rows.some((r) => r.no_result);
  const cols: { key: keyof PointsRow; label: string }[] = [
    { key: 'played', label: 'M' }, { key: 'won', label: 'W' }, { key: 'lost', label: 'L' },
    ...(!compact && anyTie ? [{ key: 'tied' as const, label: 'T' }] : []),
    ...(!compact && anyNr ? [{ key: 'no_result' as const, label: 'NR' }] : []),
    { key: 'points', label: 'Pts' },
  ];
  return (
    <View style={styles.card}>
      {!!title && (
        <View style={styles.titleRow}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.count}>{rows.length} {rows.length === 1 ? 'team' : 'teams'}</Text>
        </View>
      )}
      <View style={[styles.row, styles.headRow]}>
        <Text style={[styles.head, styles.posCol]}>#</Text>
        <Text style={[styles.head, { flex: 1 }]}>Team</Text>
        {cols.map((c) => <Text key={c.label} style={[styles.head, styles.cell]}>{c.label}</Text>)}
        <Text style={[styles.head, styles.nrr]}>NRR</Text>
      </View>
      {rows.map((r, idx) => {
        const q = qualifiers > 0 && r.played > 0 && r.position <= qualifiers; // no zone before a match is played
        const form = showForm ? (r.form || []).slice(-5) : [];
        return (
          <Pressable
            key={r.team_id}
            onPress={() => router.push(`/team/${r.team_id}`)}
            style={({ pressed }) => [styles.row, idx > 0 && styles.divider, q && styles.qualified, pressed && { opacity: 0.7 }]}>
            {q && <View style={styles.qBar} />}
            <Text style={[styles.pos, styles.posCol]}>{r.position}</Text>
            <View style={styles.teamCell}>
              <TeamLogo team={r} size={26} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{compact ? r.short_name || r.name : r.name}</Text>
                {form.length > 0 && (
                  <View style={styles.formRow}>
                    {form.map((f, i) => (
                      <View key={i} style={[styles.formDot, { backgroundColor: f === 'W' ? colors.green600 : f === 'L' ? colors.red600 : colors.grey500 }]}>
                        <Text style={styles.formText}>{f}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>
            {cols.map((c) => (
              <Text key={c.label} style={[styles.cell, styles.val, c.key === 'points' && styles.pts]}>{r[c.key] as number}</Text>
            ))}
            <Text style={[styles.nrr, styles.val]}>{nrr(Number(r.nrr) || 0)}</Text>
          </Pressable>
        );
      })}
      {!rows.length && <Text style={styles.empty}>No teams in this group yet</Text>}
      {qualifiers > 0 && rows.length > qualifiers && (
        <View style={styles.legend}>
          <View style={styles.legendBar} />
          <Text style={styles.legendText}>Top {qualifiers} qualify</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.lg, ...shadow, overflow: 'hidden' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.navy900, paddingHorizontal: 14, paddingVertical: 10 },
  title: { fontFamily: fonts.display, fontSize: 20, color: colors.white, textTransform: 'uppercase', letterSpacing: 0.5 },
  count: { fontFamily: fonts.medium, fontSize: 12, color: colors.grey300 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  headRow: { backgroundColor: colors.grey50, paddingVertical: 7 },
  head: { fontFamily: fonts.semibold, fontSize: 11, color: colors.muted, textTransform: 'uppercase' },
  posCol: { width: 20 },
  teamCell: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 4 },
  cell: { width: 26, textAlign: 'center' },
  nrr: { width: 50, textAlign: 'right' },
  val: { fontFamily: fonts.medium, fontSize: 13, color: colors.grey700 },
  pts: { fontFamily: fonts.bold, color: colors.navy900 },
  pos: { fontFamily: fonts.semibold, fontSize: 13, color: colors.grey700 },
  name: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  qualified: { backgroundColor: colors.green50 },
  qBar: { position: 'absolute', left: 0, top: 6, bottom: 6, width: 3, backgroundColor: colors.green600, borderTopRightRadius: 2, borderBottomRightRadius: 2 },
  formRow: { flexDirection: 'row', gap: 3, marginTop: 4 },
  formDot: { width: 15, height: 15, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  formText: { color: colors.white, fontFamily: fonts.bold, fontSize: 8 },
  empty: { fontFamily: fonts.text, fontSize: 13, color: colors.muted, padding: 14, textAlign: 'center' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  legendBar: { width: 3, height: 12, backgroundColor: colors.green600, borderRadius: 2 },
  legendText: { fontFamily: fonts.text, fontSize: 11, color: colors.muted },
});
