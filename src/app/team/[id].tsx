// Team profile: record, squad with roles and C/VC, fixtures and results.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { MatchCard } from '@/components/MatchCard';
import { EmptyState, ErrorState, SkeletonList } from '@/components/States';
import { TeamLogo } from '@/components/TeamLogo';
import { Badge, Card, Segmented } from '@/components/ui';
import { PLAYER_ROLE } from '@/lib/format';
import { applyTicker, useApi, useCardTicker } from '@/lib/hooks';
import { colors, fonts, radius } from '@/lib/theme';
import type { MatchCard as Match } from '@/lib/types';
import { RecordStrip } from '@/components/RecordStrip';

export default function TeamScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const team = useApi<any>(`/teams/${id}`, undefined, ['teams', 'players', 'standings', 'matches', 'stats']);
  const [tab, setTab] = useState<'squad' | 'fixtures'>('squad');
  useCardTicker(team, (d) => d.fixtures || [], (d, t) => ({ ...d, fixtures: applyTicker<Match>(d.fixtures, t) }));

  if (team.loading && !team.data) return <SkeletonList count={3} />;
  if (team.error && !team.data) return <ErrorState message={team.error} onRetry={team.reload} />;
  const t = team.data;
  if (!t) return null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={team.refreshing} onRefresh={team.refresh} tintColor={colors.white} colors={[colors.green600]} />}>
      <Stack.Screen options={{ title: t.short_name || 'Team' }} />
      <View style={styles.hero}>
        <TeamLogo team={t} size={84} />
        <Text style={styles.name}>{t.name}</Text>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          {!!t.group_name && <Badge text={t.group_name} tone="green" />}
          {t.status === 'suspended' && <Badge text="SUSPENDED" tone="red" />}
          <Badge text={`${t.players.length} players`} tone="navy" />
        </View>
        {!!t.tournament_name && <Text style={styles.sub}>{t.tournament_name}</Text>}
        {!!t.description && <Text style={styles.desc}>{t.description}</Text>}
        <RecordStrip record={t.record} />
      </View>

      <View style={{ padding: 16, gap: 12 }}>
        <Segmented options={[{ value: 'squad', label: 'Squad' }, { value: 'fixtures', label: `Fixtures (${t.fixtures.length})` }]} value={tab} onChange={setTab} />
        {tab === 'squad' ? (
          <Card style={{ padding: 0 }}>
            {t.players.map((p: any) => {
              const c = p.id === t.captain_id;
              const vc = p.id === t.vice_captain_id;
              return (
                <Pressable key={p.id} style={styles.player} onPress={() => router.push(`/player/${p.id}`)}>
                  <Avatar name={p.full_name} url={p.photo_url} size={44} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={styles.pName} numberOfLines={1}>{p.full_name}</Text>
                      {c && <Badge text="C" tone="gold" />}
                      {vc && <Badge text="VC" tone="grey" />}
                    </View>
                    <Text style={styles.pMeta}>
                      {PLAYER_ROLE[p.role] || p.role}{p.jersey_number != null ? ` · #${p.jersey_number}` : ''}
                    </Text>
                  </View>
                  {p.stats ? (
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.pStat}>{p.stats.batting?.runs ?? 0}r · {p.stats.bowling?.wickets ?? 0}w</Text>
                      <Text style={styles.pMeta}>{p.stats.matches} M</Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
            {!t.players.length && <EmptyState icon="people-outline" title="No players yet" />}
          </Card>
        ) : t.fixtures.length ? (
          t.fixtures.map((m: Match) => <MatchCard key={m.id} match={m} />)
        ) : (
          <EmptyState icon="calendar-outline" title="No fixtures yet" />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.navy900, alignItems: 'center', padding: 20, paddingTop: 8, gap: 8, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  name: { color: colors.white, fontFamily: fonts.display, fontSize: 30, textTransform: 'uppercase', textAlign: 'center' },
  sub: { color: colors.grey300, fontFamily: fonts.text, fontSize: 12 },
  desc: { color: colors.grey300, fontFamily: fonts.text, fontSize: 13, textAlign: 'center' },
  player: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  pName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text, flexShrink: 1 },
  pMeta: { fontFamily: fonts.text, fontSize: 12, color: colors.muted },
  pStat: { fontFamily: fonts.semibold, fontSize: 13, color: colors.navy900 },
});
