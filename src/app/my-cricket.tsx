// My Matches: fixtures, live games and results of the teams whose squad has this account's
// mobile number. Same look as the Matches tab (status filter, day sections, match cards).
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { MatchCard } from '@/components/MatchCard';
import { EmptyState, ErrorState, SkeletonList } from '@/components/States';
import { Segmented } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { formatDayHeading } from '@/lib/format';
import { applyTicker, useApi, useCardTicker } from '@/lib/hooks';
import { colors, fonts } from '@/lib/theme';
import type { MatchCard as Match } from '@/lib/types';

type MyPlayer = {
  player: null | { id: number; full_name: string; teams: { id: number; name: string; is_captain: boolean }[] };
  matches?: Match[];
};
type Filter = 'all' | 'upcoming' | 'live' | 'completed';

const IS: Record<Exclude<Filter, 'all'>, (m: Match) => boolean> = {
  upcoming: (m) => m.status === 'scheduled',
  live: (m) => m.status === 'live' || m.status === 'innings_break',
  completed: (m) => ['completed', 'abandoned', 'cancelled'].includes(m.status),
};

export default function MyMatchesScreen() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<Filter>('all');
  const q = useApi<MyPlayer>(user ? '/me/player' : null, undefined, ['matches', 'players', 'teams']);
  useCardTicker(q, (d) => d.matches || [], (d, t) => ({ ...d, matches: applyTicker(d.matches, t) || d.matches }));

  const all = q.data?.matches || [];
  const count = (f: Filter) => (f === 'all' ? all.length : all.filter(IS[f]).length);
  const options = (['all', 'upcoming', 'live', 'completed'] as Filter[]).map((f) => ({
    value: f, label: `${f === 'all' ? 'All' : f[0].toUpperCase() + f.slice(1)} ${count(f)}`,
  }));

  const sections = useMemo(() => {
    const list = filter === 'all' ? [...all] : all.filter(IS[filter]);
    if (filter === 'completed') list.reverse();
    const out: { title: string; data: Match[] }[] = [];
    for (const m of list) {
      const title = formatDayHeading(m.scheduled_at);
      const last = out[out.length - 1];
      if (last && last.title === title) last.data.push(m);
      else out.push({ title, data: [m] });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.data, filter]);

  if (!user) {
    return <EmptyState icon="person-outline" title="Log in first" message="Log in with the mobile number your captain added you with." action="Log in" onAction={() => router.push('/auth/login')} />;
  }
  if (q.loading && !q.data) return <View style={{ flex: 1, backgroundColor: colors.bg }}><SkeletonList count={4} /></View>;
  if (q.error && !q.data) return <ErrorState message={q.error} onRetry={q.reload} />;

  const p = q.data?.player;
  if (!p) {
    return (
      <EmptyState
        icon="person-add-outline"
        title="No player profile linked"
        message={user.mobile
          ? `No team has added a player with ${user.mobile} yet. Ask your captain to add you to the squad with this number.`
          : 'Add your mobile number to your profile. Your captain must add you to the squad with the same number.'}
        action={user.mobile ? undefined : 'Edit profile'}
        onAction={user.mobile ? undefined : () => router.push('/profile/edit')}
      />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={styles.head}>
        <Text style={styles.name} numberOfLines={1}>{p.full_name}</Text>
        <Text style={styles.teams} numberOfLines={1}>
          {p.teams.length ? p.teams.map((t) => `${t.name}${t.is_captain ? ' (C)' : ''}`).join(' · ') : 'Not in a team squad yet'}
        </Text>
      </View>
      <View style={{ paddingVertical: 10 }}>
        <Segmented scroll options={options} value={filter} onChange={setFilter} />
      </View>
      <SectionList
        sections={sections}
        keyExtractor={(m) => String(m.id)}
        contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 12, flexGrow: 1 }}
        stickySectionHeadersEnabled={false}
        refreshControl={<RefreshControl refreshing={q.refreshing} onRefresh={q.refresh} tintColor={colors.green600} colors={[colors.green600]} />}
        renderSectionHeader={({ section }) => <Text style={styles.day}>{section.title}</Text>}
        renderItem={({ item }) => <MatchCard match={item} big={IS.live(item)} />}
        ListEmptyComponent={
          <EmptyState
            icon={filter === 'live' ? 'radio-outline' : 'calendar-outline'}
            title={filter === 'live' ? 'No live match right now' : filter === 'completed' ? 'No results yet' : filter === 'upcoming' ? 'No upcoming matches' : 'No matches yet'}
            message={filter === 'all' ? "Your team's fixtures appear here once they are published." : undefined}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  head: { backgroundColor: colors.navy900, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, gap: 2 },
  name: { fontFamily: fonts.display, fontSize: 22, color: colors.white, textTransform: 'uppercase' },
  teams: { fontFamily: fonts.text, fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  day: { fontFamily: fonts.semibold, fontSize: 12, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 8 },
});
