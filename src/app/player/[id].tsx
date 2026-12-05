// Player profile: photo, role, styles, teams, career batting/bowling, POTM awards, recent form.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { SectionHeader } from '@/components/SectionHeader';
import { ErrorState, SkeletonList } from '@/components/States';
import { TeamLogo } from '@/components/TeamLogo';
import { Badge, Card } from '@/components/ui';
import { formatDate, PLAYER_ROLE } from '@/lib/format';
import { useApi } from '@/lib/hooks';
import { colors, fonts, radius } from '@/lib/theme';

function Grid({ items }: { items: [string, string | number | null | undefined][] }) {
  return (
    <View style={styles.grid}>
      {items.map(([k, v]) => (
        <View key={k} style={styles.cell}>
          <Text style={styles.cellValue}>{v ?? '-'}</Text>
          <Text style={styles.cellLabel}>{k}</Text>
        </View>
      ))}
    </View>
  );
}

export default function PlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = useApi<any>(`/players/${id}`, undefined, ['players', 'stats']);

  if (p.loading && !p.data) return <SkeletonList count={3} />;
  if (p.error && !p.data) return <ErrorState message={p.error} onRetry={p.reload} />;
  const pl = p.data;
  if (!pl) return null;
  const o = pl.stats?.overall || { matches: 0, batting: {}, bowling: {} };
  const bat = o.batting || {};
  const bowl = o.bowling || {};
  const current = pl.teams?.[0];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={p.refreshing} onRefresh={p.refresh} tintColor={colors.white} colors={[colors.green600]} />}>
      <Stack.Screen options={{ title: 'Player' }} />
      <View style={styles.hero}>
        <Avatar name={pl.full_name} url={pl.photo_url} size={96} />
        <Text style={styles.name}>{pl.full_name}</Text>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Badge text={(PLAYER_ROLE[pl.role] || pl.role || 'Player').toUpperCase()} tone="green" />
          {pl.jersey_number != null && <Badge text={`#${pl.jersey_number}`} tone="navy" />}
          {current?.is_captain && <Badge text="CAPTAIN" tone="gold" />}
          {current?.is_vice_captain && <Badge text="VICE-CAPTAIN" tone="grey" />}
        </View>
        <View style={styles.styles}>
          <View style={styles.styleItem}>
            <Ionicons name="baseball-outline" size={16} color={colors.green500} />
            <Text style={styles.styleText}>{pl.batting_style || 'Batting style n/a'}</Text>
          </View>
          <View style={styles.styleItem}>
            <Ionicons name="sync-outline" size={16} color={colors.green500} />
            <Text style={styles.styleText}>{pl.bowling_style || 'Does not bowl'}</Text>
          </View>
          {pl.age != null && (
            <View style={styles.styleItem}>
              <Ionicons name="person-outline" size={16} color={colors.green500} />
              <Text style={styles.styleText}>{pl.age} years</Text>
            </View>
          )}
        </View>
      </View>

      <View style={{ padding: 16, gap: 20 }}>
        {pl.teams?.length > 0 && (
          <View>
            <SectionHeader title="Teams" />
            <View style={{ gap: 8 }}>
              {pl.teams.map((t: any) => (
                <Card key={t.id} onPress={() => router.push(`/team/${t.id}`)} style={styles.team}>
                  <TeamLogo team={t} size={36} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.teamName}>{t.name}</Text>
                    <Text style={styles.muted}>{t.tournament_name}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.grey500} />
                </Card>
              ))}
            </View>
          </View>
        )}

        <View>
          <SectionHeader title="Batting" />
          <Grid items={[
            ['Matches', o.matches], ['Innings', bat.innings], ['Runs', bat.runs], ['Highest', bat.highest != null ? `${bat.highest}${bat.highest_not_out ? '*' : ''}` : null],
            ['Average', bat.average], ['Strike rate', bat.strike_rate], ['4s', bat.fours], ['6s', bat.sixes],
            ['50s', bat.fifties], ['Not outs', bat.not_outs],
          ]} />
        </View>
        <View>
          <SectionHeader title="Bowling" />
          <Grid items={[
            ['Innings', bowl.innings], ['Overs', bowl.overs], ['Wickets', bowl.wickets], ['Best', bowl.best],
            ['Economy', bowl.economy], ['Average', bowl.average], ['Dots', bowl.dots], ['Maidens', bowl.maidens],
          ]} />
        </View>

        <View>
          <SectionHeader title="Player of the match" />
          {pl.player_of_match?.length ? (
            <View style={{ gap: 8 }}>
              {pl.player_of_match.map((a: any) => (
                <Card key={a.match_id} onPress={() => router.push(`/match/${a.match_id}`)} style={styles.team}>
                  <Ionicons name="star" size={22} color={colors.gold} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.teamName}>{a.result_text || 'Match'}</Text>
                    <Text style={styles.muted}>{formatDate(a.scheduled_at)}</Text>
                  </View>
                </Card>
              ))}
            </View>
          ) : (
            <Card><Text style={styles.muted}>No awards yet.</Text></Card>
          )}
        </View>

        {pl.stats?.recent?.length > 0 && (
          <View>
            <SectionHeader title="Recent matches" />
            <Card style={{ padding: 0 }}>
              {pl.stats.recent.map((r: any) => (
                <Pressable key={r.match_id} style={styles.recent} onPress={() => router.push(`/match/${r.match_id}`)}>
                  <Text style={[styles.muted, { width: 70 }]}>Match {r.match_id}</Text>
                  <Text style={styles.recentText}>
                    {r.batting ? `${r.batting.runs}${r.batting.is_out ? '' : '*'} (${r.batting.balls})` : 'DNB'}
                  </Text>
                  <Text style={styles.recentText}>
                    {r.bowling ? `${r.bowling.wickets}/${r.bowling.runs} (${r.bowling.overs})` : '-'}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={colors.grey300} />
                </Pressable>
              ))}
            </Card>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.navy900, alignItems: 'center', padding: 20, paddingTop: 8, gap: 10, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  name: { color: colors.white, fontFamily: fonts.display, fontSize: 30, textTransform: 'uppercase', textAlign: 'center' },
  styles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 4 },
  styleItem: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.navy800, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  styleText: { color: colors.grey300, fontFamily: fonts.medium, fontSize: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: colors.white, borderRadius: radius.lg, overflow: 'hidden' },
  cell: { width: '25%', paddingVertical: 12, alignItems: 'center', borderColor: colors.grey100, borderRightWidth: 1, borderBottomWidth: 1 },
  cellValue: { fontFamily: fonts.display, fontSize: 22, color: colors.navy900 },
  cellLabel: { fontFamily: fonts.medium, fontSize: 10, color: colors.muted, textTransform: 'uppercase', textAlign: 'center' },
  team: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  teamName: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  muted: { fontFamily: fonts.text, fontSize: 12, color: colors.muted },
  recent: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  recentText: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, color: colors.navy900 },
});
