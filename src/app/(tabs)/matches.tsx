// Match centre: Upcoming / Live / Completed with a group filter.
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { MatchCard } from '@/components/MatchCard';
import { EmptyState, ErrorState, SkeletonList } from '@/components/States';
import { TabHeader } from '@/components/TabHeader';
import { Segmented } from '@/components/ui';
import { formatDayHeading } from '@/lib/format';
import { useTournament } from '@/lib/tournament';
import { applyTicker, useApi, useCardTicker } from '@/lib/hooks';
import { colors, fonts } from '@/lib/theme';
import type { MatchCard as Match } from '@/lib/types';

type Status = 'upcoming' | 'live' | 'completed';
const STATUSES: { value: Status; label: string }[] = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'live', label: 'Live' },
  { value: 'completed', label: 'Completed' },
];

export default function MatchesScreen() {
  const params = useLocalSearchParams<{ status?: string; groupId?: string }>();
  const [status, setStatus] = useState<Status>('upcoming');
  const [groupId, setGroupId] = useState<number>(0);

  // Deep links from Home ("All results", a group card).
  useEffect(() => {
    if (params.status && ['upcoming', 'live', 'completed'].includes(params.status)) setStatus(params.status as Status);
  }, [params.status]);
  useEffect(() => {
    if (params.groupId) setGroupId(Number(params.groupId) || 0);
  }, [params.groupId]);

  const { tid, resolved } = useTournament();
  useEffect(() => setGroupId(0), [tid]);
  const tournament = { data: tid ? { id: tid } : null };
  const groups = useApi<{ id: number; name: string }[]>(
    tournament.data?.id ? `/tournaments/${tournament.data.id}/groups` : null, undefined, ['groups']);
  const matches = useApi<Match[]>(resolved ? '/matches' : null, { status, groupId: groupId || undefined, tournamentId: tid || undefined }, ['matches', 'standings']);
  useCardTicker(matches, (d) => d, (d, t) => applyTicker(d, t) || d);

  const sections = useMemo(() => {
    const list = [...(matches.data || [])];
    if (status === 'completed') list.reverse();
    const out: { title: string; data: Match[] }[] = [];
    for (const m of list) {
      const title = formatDayHeading(m.scheduled_at);
      const last = out[out.length - 1];
      if (last && last.title === title) last.data.push(m);
      else out.push({ title, data: [m] });
    }
    return out;
  }, [matches.data, status]);

  const groupOptions = [{ value: 0, label: 'All groups' }, ...(groups.data || []).map((g) => ({ value: g.id, label: g.name }))];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TabHeader title="Matches" subtitle="Match centre">
        <Segmented dark options={STATUSES} value={status} onChange={setStatus} />
      </TabHeader>
      {groupOptions.length > 2 && (
        <View style={{ paddingVertical: 10 }}>
          <Segmented scroll options={groupOptions} value={groupId} onChange={setGroupId} />
        </View>
      )}
      {matches.loading && !matches.data ? (
        <SkeletonList count={4} />
      ) : matches.error && !matches.data ? (
        <ErrorState message={matches.error} onRetry={matches.reload} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(m) => String(m.id)}
          contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 12, flexGrow: 1 }}
          stickySectionHeadersEnabled={false}
          refreshControl={<RefreshControl refreshing={matches.refreshing} onRefresh={matches.refresh} tintColor={colors.green600} colors={[colors.green600]} />}
          renderSectionHeader={({ section }) => <Text style={styles.day}>{section.title}</Text>}
          renderItem={({ item }) => <MatchCard match={item} big={status === 'live'} />}
          ListEmptyComponent={
            <EmptyState
              icon={status === 'live' ? 'radio-outline' : 'calendar-outline'}
              title={status === 'live' ? 'No live matches right now' : status === 'upcoming' ? 'No upcoming matches' : 'No results yet'}
              message={status === 'live' ? 'Live scores appear here as soon as a match starts.' : undefined}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  day: { fontFamily: fonts.semibold, fontSize: 12, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 8 },
});
