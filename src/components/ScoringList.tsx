// Matches the signed-in scorer/admin may score, split by state.
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { MatchCard } from '@/components/MatchCard';
import { EmptyState, ErrorState, SkeletonList } from '@/components/States';
import { Segmented } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useScorable } from '@/lib/scoring';
import { colors } from '@/lib/theme';

type Filter = 'live' | 'upcoming' | 'completed';
const isLive = (s: string) => s === 'live' || s === 'innings_break';

export function ScoringList() {
  const { isStaff } = useAuth();
  const { list } = useScorable();
  const [filter, setFilter] = useState<Filter | null>(null);

  // Open on the most useful list: in progress, else to start, else finished.
  useEffect(() => {
    if (filter || !list.data) return;
    setFilter(list.data.some((m) => isLive(m.status)) ? 'live' : list.data.some((m) => m.status === 'scheduled') ? 'upcoming' : 'completed');
  }, [list.data, filter]);

  const f = filter || 'live';
  const counts = useMemo(() => {
    const d = list.data || [];
    return {
      live: d.filter((m) => isLive(m.status)).length,
      upcoming: d.filter((m) => m.status === 'scheduled').length,
      completed: d.filter((m) => m.status === 'completed' || m.status === 'abandoned').length,
    };
  }, [list.data]);
  const data = useMemo(() => (list.data || []).filter((m) =>
    f === 'live' ? isLive(m.status) : f === 'upcoming' ? m.status === 'scheduled' : m.status === 'completed' || m.status === 'abandoned'), [list.data, f]);

  if (!isStaff) return <EmptyState icon="lock-closed-outline" title="Scorers only" message="Ask an organiser to give your account the Scorer role." />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ padding: 16, paddingBottom: 6 }}>
        <Segmented
          options={[
            { value: 'live', label: `In progress (${counts.live})` },
            { value: 'upcoming', label: `To start (${counts.upcoming})` },
            { value: 'completed', label: `Finished (${counts.completed})` },
          ]}
          value={f}
          onChange={setFilter}
        />
      </View>
      {list.loading && !list.data ? (
        <SkeletonList count={3} />
      ) : list.error && !list.data ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(m) => String(m.id)}
          contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} tintColor={colors.green600} colors={[colors.green600]} />}
          ListEmptyComponent={
            <EmptyState
              icon="clipboard-outline"
              title={f === 'live' ? 'No match in progress' : f === 'upcoming' ? 'No match to start' : 'No finished matches'}
              message={(list.data || []).length ? 'Check the other lists above.' : 'No matches are assigned to you yet. An organiser assigns scorers in the admin panel (Matches → edit → Scorer).'}
            />
          }
          renderItem={({ item }) => <MatchCard match={item} onPress={() => router.push(`/scoring/${item.id}`)} />}
        />
      )}
    </View>
  );
}
