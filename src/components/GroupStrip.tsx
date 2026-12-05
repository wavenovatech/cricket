// Home: one card per group in a horizontal strip, plus a note for teams awaiting the group draw.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius } from '@/lib/theme';
import type { PointsRow, StandingsTable } from './PointsTable';
import { TeamLogo } from './TeamLogo';

export function GroupStrip({ groups, unassigned }: { groups: StandingsTable[]; unassigned: PointsRow[] }) {
  return (
    <View style={{ gap: 10 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 16 }} style={{ marginRight: -16 }}>
        {groups.map((g) => {
          const leader = g.rows.find((r) => r.played > 0);
          return (
            <Pressable
              key={g.group_id}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}
              onPress={() => router.push({ pathname: '/matches', params: { groupId: String(g.group_id) } })}>
              <Text style={styles.name} numberOfLines={1}>{g.group_name}</Text>
              {g.rows.length ? (
                <>
                  <View style={styles.logos}>
                    {g.rows.slice(0, 4).map((r, i) => (
                      <View key={r.team_id} style={[styles.logoRing, i > 0 && { marginLeft: -10 }]}>
                        <TeamLogo team={r} size={30} />
                      </View>
                    ))}
                    {g.rows.length > 4 && <Text style={styles.more}>+{g.rows.length - 4}</Text>}
                  </View>
                  <Text style={styles.meta} numberOfLines={1}>
                    {leader ? `Top: ${leader.short_name || leader.name} · ${leader.points} pts` : `${g.rows.length} ${g.rows.length === 1 ? 'team' : 'teams'}`}
                  </Text>
                </>
              ) : (
                <View style={styles.pending}>
                  <Ionicons name="shuffle-outline" size={18} color={colors.grey300} />
                  <Text style={styles.pendingText}>Draw pending</Text>
                </View>
              )}
              <View style={styles.footer}>
                <Text style={styles.link}>Fixtures</Text>
                <Ionicons name="chevron-forward" size={14} color={colors.green500} />
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      {unassigned.length > 0 && (
        <View style={styles.waiting}>
          <Ionicons name="time-outline" size={18} color={colors.amber500} />
          <Text style={styles.waitingText}>
            {unassigned.length} {unassigned.length === 1 ? 'team is' : 'teams are'} waiting for the group draw
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: 150, backgroundColor: colors.navy800, borderRadius: radius.lg, padding: 14, gap: 10 },
  name: { color: colors.white, fontFamily: fonts.display, fontSize: 22, textTransform: 'uppercase', letterSpacing: 0.5 },
  logos: { flexDirection: 'row', alignItems: 'center', height: 34 },
  logoRing: { borderRadius: 20, borderWidth: 2, borderColor: colors.navy800 },
  more: { color: colors.grey300, fontFamily: fonts.semibold, fontSize: 12, marginLeft: 6 },
  meta: { color: colors.grey300, fontFamily: fonts.text, fontSize: 12 },
  pending: { height: 34 + 10 + 16, justifyContent: 'center', alignItems: 'flex-start', gap: 4 },
  pendingText: { color: colors.grey300, fontFamily: fonts.medium, fontSize: 12 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 2, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.15)', paddingTop: 8 },
  link: { color: colors.green500, fontFamily: fonts.semibold, fontSize: 12 },
  waiting: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.amber50, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10 },
  waitingText: { flex: 1, fontFamily: fonts.medium, fontSize: 13, color: colors.grey700 },
});
