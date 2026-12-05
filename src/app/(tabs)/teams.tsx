// Teams list: logo, name, group, captain, record.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { EmptyState, ErrorState, SkeletonList } from '@/components/States';
import { TabHeader } from '@/components/TabHeader';
import { TeamLogo } from '@/components/TeamLogo';
import { Badge, Segmented } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useTournament } from '@/lib/tournament';
import { useApi } from '@/lib/hooks';
import { colors, fonts, radius, shadow } from '@/lib/theme';

type Team = {
  id: number; name: string; short_name: string | null; logo_url: string | null; group_id: number | null; group_name: string | null;
  captain: { full_name: string } | null; players: unknown[];
  record: { played: number; won: number; lost: number; tied: number; no_result: number; points: number };
};

export default function TeamsScreen() {
  const { user } = useAuth();
  const sel = useTournament();
  const teams = useApi<Team[]>(sel.resolved ? '/teams' : null, sel.tid ? { tournamentId: sel.tid } : undefined, ['teams', 'groups', 'standings', 'players']);
  const [q, setQ] = useState('');
  const [group, setGroup] = useState<string>('all');

  const groups = useMemo(() => {
    const names = Array.from(new Set((teams.data || []).map((t) => t.group_name).filter(Boolean))) as string[];
    return [{ value: 'all', label: 'All' }, ...names.map((n) => ({ value: n, label: n }))];
  }, [teams.data]);

  const list = useMemo(() => (teams.data || []).filter((t) =>
    (group === 'all' || t.group_name === group) && (!q || t.name.toLowerCase().includes(q.toLowerCase()))), [teams.data, q, group]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TabHeader
        title="Teams"
        subtitle={teams.data ? `${teams.data.length} teams` : 'Squads'}
        right={
          <Pressable
            style={styles.create}
            onPress={() => router.push(user ? '/my-teams/create' : '/auth/login')}
            accessibilityLabel="Create your team">
            <Ionicons name="add" size={18} color={colors.white} />
            <Text style={styles.createText}>Create</Text>
          </Pressable>
        }>
        <View style={styles.search}>
          <Ionicons name="search" size={18} color={colors.grey500} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search teams" placeholderTextColor={colors.grey500} style={styles.searchInput} />
        </View>
      </TabHeader>
      {groups.length > 2 && (
        <View style={{ paddingVertical: 10 }}>
          <Segmented scroll options={groups} value={group} onChange={setGroup} />
        </View>
      )}
      {teams.loading && !teams.data ? (
        <SkeletonList count={5} height={80} />
      ) : teams.error && !teams.data ? (
        <ErrorState message={teams.error} onRetry={teams.reload} />
      ) : (
        <FlatList
          data={list}
          keyExtractor={(t) => String(t.id)}
          contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 12, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={teams.refreshing} onRefresh={teams.refresh} tintColor={colors.green600} colors={[colors.green600]} />}
          ListEmptyComponent={<EmptyState icon="shield-outline" title={q ? 'No teams match your search' : 'No teams yet'} />}
          renderItem={({ item: t }) => (
            <Pressable onPress={() => router.push(`/team/${t.id}`)} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}>
              <TeamLogo team={t} size={54} />
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.name} numberOfLines={1}>{t.name}</Text>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  {!!t.group_name && <Badge text={t.group_name} tone="navy" />}
                  <Text style={styles.meta}>{t.players.length} players</Text>
                </View>
                {!!t.captain && (
                  <Text style={styles.meta} numberOfLines={1}>
                    <Text style={{ fontFamily: fonts.semibold, color: colors.grey700 }}>C </Text>{t.captain.full_name}
                  </Text>
                )}
              </View>
              <View style={styles.record}>
                <Text style={styles.pts}>{t.record.points}</Text>
                <Text style={styles.ptsLabel}>PTS</Text>
                <Text style={styles.wl}>{t.record.won}W · {t.record.lost}L</Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  create: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.green600, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  createText: { color: colors.white, fontFamily: fonts.semibold, fontSize: 13 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.white, borderRadius: radius.md, paddingHorizontal: 12 },
  searchInput: { flex: 1, paddingVertical: 10, fontFamily: fonts.text, fontSize: 15, color: colors.text },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, ...shadow },
  name: { fontFamily: fonts.display, fontSize: 20, color: colors.navy900, textTransform: 'uppercase' },
  meta: { fontFamily: fonts.text, fontSize: 12, color: colors.muted },
  record: { alignItems: 'center', minWidth: 60 },
  pts: { fontFamily: fonts.display, fontSize: 26, color: colors.green600, lineHeight: 28 },
  ptsLabel: { fontFamily: fonts.semibold, fontSize: 10, color: colors.muted },
  wl: { fontFamily: fonts.medium, fontSize: 11, color: colors.grey700, marginTop: 2 },
});
