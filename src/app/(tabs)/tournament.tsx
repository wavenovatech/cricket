// Tournament: overview, format, rules, groups, points table, statistics, sponsors.
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { PointsTable, splitTables, type PointsRow, type StandingsTable } from '@/components/PointsTable';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState, ErrorState, SkeletonList } from '@/components/States';
import { TabHeader } from '@/components/TabHeader';
import { TournamentPicker } from '@/components/TournamentPicker';
import { useTournamentPath } from '@/lib/tournament';
import { TeamLogo } from '@/components/TeamLogo';
import { Card, InfoRow, Segmented } from '@/components/ui';
import { formatDate, FORMAT } from '@/lib/format';
import { useApi } from '@/lib/hooks';
import { colors, fonts, radius } from '@/lib/theme';
import { Markdown } from '@/components/Markdown';

type Section = 'overview' | 'points' | 'groups' | 'stats' | 'rules';
const SECTIONS: { value: Section; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'points', label: 'Points Table' },
  { value: 'groups', label: 'Groups' },
  { value: 'stats', label: 'Stats' },
  { value: 'rules', label: 'Rules & Format' },
];

export default function TournamentScreen() {
  const params = useLocalSearchParams<{ section?: string }>();
  const [section, setSection] = useState<Section>('overview');
  useEffect(() => {
    if (params.section && SECTIONS.some((s) => s.value === params.section)) setSection(params.section as Section);
  }, [params.section]);

  const tPath = useTournamentPath();
  const t = useApi<any>(tPath, undefined, ['tournaments', 'teams', 'matches', 'groups']);
  const tid = t.data?.id;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TabHeader title={t.data?.short_name || t.data?.name || 'Tournament'} subtitle={t.data ? [t.data.name, t.data.edition, t.data.year].filter(Boolean).join(' · ') : undefined} right={<TournamentPicker />}>
        <View style={{ marginHorizontal: -16 }}>
          <ScrollSegments value={section} onChange={setSection} />
        </View>
      </TabHeader>
      {t.loading && !t.data ? (
        <SkeletonList count={3} />
      ) : t.error && !t.data ? (
        <ErrorState message={t.error} onRetry={t.reload} />
      ) : !t.data ? (
        <EmptyState icon="trophy-outline" title="No tournament yet" />
      ) : section === 'overview' ? (
        <Overview t={t.data} refreshing={t.refreshing} onRefresh={t.refresh} />
      ) : section === 'points' ? (
        <Points tid={tid} />
      ) : section === 'groups' ? (
        <Groups tid={tid} />
      ) : section === 'stats' ? (
        <Stats tid={tid} />
      ) : (
        <Rules t={t.data} />
      )}
    </View>
  );
}

function ScrollSegments({ value, onChange }: { value: Section; onChange: (s: Section) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
      {SECTIONS.map((s) => {
        const active = s.value === value;
        return (
          <Pressable key={s.value} onPress={() => onChange(s.value)} style={[styles.tab, active && styles.tabActive]}>
            <Text style={[styles.tabText, active && { color: colors.navy900 }]}>{s.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function Overview({ t, refreshing, onRefresh }: { t: any; refreshing: boolean; onRefresh: () => void }) {
  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.green600} colors={[colors.green600]} />}>
      <Card style={{ gap: 8 }}>
        <Text style={styles.big}>{t.name}</Text>
        {!!t.description && <Text style={styles.body}>{t.description}</Text>}
      </Card>
      {t.champion && (
        <Pressable style={styles.champion} onPress={() => router.push(`/team/${t.champion.id}`)}>
          <Ionicons name="trophy" size={28} color={colors.gold} />
          <TeamLogo team={t.champion} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={styles.championLabel}>Champions</Text>
            <Text style={styles.championName}>{t.champion.name}</Text>
          </View>
        </Pressable>
      )}
      <View style={styles.statsGrid}>
        {[
          ['Teams', t.summary?.teams], ['Players', t.summary?.players], ['Matches', t.summary?.matches],
          ['Completed', t.summary?.completed], ['Upcoming', t.summary?.upcoming], ['Groups', t.summary?.groups],
        ].map(([label, value]) => (
          <View key={label} style={styles.statBox}>
            <Text style={styles.statValue}>{value ?? 0}</Text>
            <Text style={styles.statLabel}>{label}</Text>
          </View>
        ))}
      </View>
      <Card>
        <InfoRow icon="calendar-outline" label="Dates" value={`${formatDate(t.start_date)} – ${formatDate(t.end_date)}`} />
        <InfoRow icon="location-outline" label="Venue" value={t.venue || 'To be announced'} />
        <InfoRow icon="git-network-outline" label="Format" value={FORMAT[t.format] || t.format} />
        <InfoRow icon="speedometer-outline" label="Overs per innings" value={t.overs_per_innings} />
        <InfoRow icon="people-outline" label="Players per side · squad limit" value={`${t.players_per_team} · ${t.squad_limit}`} />
      </Card>
      <Pressable style={styles.linkCard} onPress={() => router.push('/sponsors')}>
        <Ionicons name="ribbon-outline" size={22} color={colors.green600} />
        <Text style={styles.linkText}>Sponsors & partners</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.grey500} />
      </Pressable>
      {t.registration_open && (
        <Pressable style={[styles.linkCard, { backgroundColor: colors.green600 }]} onPress={() => router.push('/my-teams/create')}>
          <Ionicons name="add-circle-outline" size={22} color={colors.white} />
          <Text style={[styles.linkText, { color: colors.white }]}>Registration is open: create your team</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.white} />
        </Pressable>
      )}
    </ScrollView>
  );
}

function Rules({ t }: { t: any }) {
  const content = useApi<any>('/content', undefined, ['content']);
  const extra = content.data?.rules?.body;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 }}>
      <View>
        <SectionHeader title="Format" />
        <Card>
          <InfoRow icon="git-network-outline" label="Structure" value={FORMAT[t.format] || t.format} />
          <InfoRow icon="speedometer-outline" label="Overs" value={`${t.overs_per_innings} overs per side`} />
          {t.qualifiers_per_group ? <InfoRow icon="arrow-up-circle-outline" label="Qualification" value={`Top ${t.qualifiers_per_group} from each group`} /> : null}
          <InfoRow icon="stats-chart-outline" label="Points" value={`Win ${t.points_win} · Tie ${t.points_tie} · No result ${t.points_no_result}`} />
          <InfoRow icon="swap-vertical-outline" label="Tie-breaker" value="Points, then net run rate (NRR)" />
        </Card>
      </View>
      <View>
        <SectionHeader title="Rules" />
        <Card>
          {t.rules ? <Markdown>{t.rules}</Markdown> : <Text style={styles.body}>Rules will be published soon.</Text>}
        </Card>
      </View>
      {!!extra && extra !== t.rules && (
        <View>
          <SectionHeader title="General rules" />
          <Card><Markdown>{extra}</Markdown></Card>
        </View>
      )}
    </ScrollView>
  );
}

type PointsData = { qualifiers_per_group: number; tables: StandingsTable[] };
const usePoints = (tid: number) => useApi<PointsData>(`/tournaments/${tid}/points-table`, undefined, ['standings', 'matches', 'groups', 'teams']);

function Points({ tid }: { tid: number }) {
  const p = usePoints(tid);
  if (p.loading && !p.data) return <SkeletonList count={2} height={220} />;
  if (p.error && !p.data) return <ErrorState message={p.error} onRetry={p.reload} />;
  const st = splitTables(p.data?.tables);
  const hasGroups = st.groups.length > 0;
  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={p.refreshing} onRefresh={p.refresh} tintColor={colors.green600} colors={[colors.green600]} />}>
      {!st.visible.length && (
        <EmptyState
          icon="list-outline"
          title={hasGroups ? 'Groups not drawn yet' : 'No standings yet'}
          message={hasGroups && st.unassigned.length ? `${st.unassigned.length} teams are waiting for the group draw.` : 'The table fills up once matches are played.'}
        />
      )}
      {st.visible.map((g) => (
        <PointsTable key={g.group_id ?? 'all'} title={g.group_name} rows={g.rows} qualifiers={hasGroups ? p.data!.qualifiers_per_group : 0} showForm />
      ))}
      {st.visible.length > 0 && <Text style={styles.note}>M played · W won · L lost · T tied · NR no result · NRR net run rate</Text>}
    </ScrollView>
  );
}

function Groups({ tid }: { tid: number }) {
  const p = usePoints(tid);
  if (p.loading && !p.data) return <SkeletonList count={2} height={200} />;
  if (p.error && !p.data) return <ErrorState message={p.error} onRetry={p.reload} />;
  const st = splitTables(p.data?.tables);
  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={p.refreshing} onRefresh={p.refresh} tintColor={colors.green600} colors={[colors.green600]} />}>
      {!st.groups.length && <EmptyState icon="grid-outline" title="No groups in this tournament" message="All teams play in a single table." />}
      {st.groups.map((group) => (
        <Card key={group.group_id} style={{ padding: 0, overflow: 'hidden' }}>
          <View style={styles.groupHead}>
            <View style={{ flex: 1 }}>
              <Text style={styles.groupTitle}>{group.group_name}</Text>
              <Text style={styles.groupCount}>{group.rows.length ? `${group.rows.length} ${group.rows.length === 1 ? 'team' : 'teams'}` : 'Draw pending'}</Text>
            </View>
            <Pressable
              style={styles.groupBtn}
              onPress={() => router.push({ pathname: '/matches', params: { groupId: String(group.group_id) } })}
              hitSlop={8}>
              <Ionicons name="calendar-outline" size={14} color={colors.navy900} />
              <Text style={styles.groupBtnText}>Fixtures</Text>
            </Pressable>
          </View>
          {group.rows.map((team) => <GroupTeam key={team.team_id} team={team} />)}
          {!group.rows.length && (
            <View style={styles.groupEmpty}>
              <Ionicons name="shuffle-outline" size={18} color={colors.grey500} />
              <Text style={styles.groupEmptyText}>Teams will appear here after the draw</Text>
            </View>
          )}
        </Card>
      ))}
      {st.groups.length > 0 && st.unassigned.length > 0 && (
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <View style={[styles.groupHead, { backgroundColor: colors.amber50 }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.groupTitle, { color: colors.grey900, fontSize: 18 }]}>Awaiting group draw</Text>
              <Text style={[styles.groupCount, { color: colors.grey600 }]}>{st.unassigned.length} {st.unassigned.length === 1 ? 'team' : 'teams'}</Text>
            </View>
            <Ionicons name="time-outline" size={22} color={colors.amber500} />
          </View>
          {st.unassigned.map((team) => <GroupTeam key={team.team_id} team={team} hideStats />)}
        </Card>
      )}
    </ScrollView>
  );
}

function GroupTeam({ team, hideStats }: { team: PointsRow; hideStats?: boolean }) {
  return (
    <Pressable style={({ pressed }) => [styles.groupTeam, pressed && { backgroundColor: colors.grey50 }]} onPress={() => router.push(`/team/${team.team_id}`)}>
      <TeamLogo team={team} size={36} />
      <View style={{ flex: 1 }}>
        <Text style={styles.groupTeamName} numberOfLines={1}>{team.name}</Text>
        {!hideStats && <Text style={styles.groupTeamSub}>{team.played} played · {team.won} won</Text>}
      </View>
      {!hideStats && (
        <View style={styles.ptsPill}>
          <Text style={styles.ptsValue}>{team.points}</Text>
          <Text style={styles.ptsLabel}>PTS</Text>
        </View>
      )}
      <Ionicons name="chevron-forward" size={16} color={colors.grey500} />
    </Pressable>
  );
}


type StatKey = 'most_runs' | 'most_wickets' | 'highest_scores' | 'best_bowling' | 'most_sixes' | 'most_fours' | 'best_strike_rate' | 'best_economy' | 'player_of_match';
const STAT_TABS: { value: StatKey; label: string; unit: string }[] = [
  { value: 'most_runs', label: 'Most runs', unit: 'Runs' },
  { value: 'most_wickets', label: 'Most wickets', unit: 'Wkts' },
  { value: 'highest_scores', label: 'Highest scores', unit: 'Runs' },
  { value: 'best_bowling', label: 'Best bowling', unit: 'Figures' },
  { value: 'most_sixes', label: 'Most 6s', unit: '6s' },
  { value: 'most_fours', label: 'Most 4s', unit: '4s' },
  { value: 'best_strike_rate', label: 'Strike rate', unit: 'SR' },
  { value: 'best_economy', label: 'Economy', unit: 'Econ' },
  { value: 'player_of_match', label: 'Player of the match', unit: 'Awards' },
];

function statLine(key: StatKey, r: any): { value: string; sub: string } {
  const b = r.batting || {};
  const w = r.bowling || {};
  switch (key) {
    case 'most_runs': return { value: String(b.runs), sub: `${r.matches} M · HS ${b.highest}${b.highest_not_out ? '*' : ''} · SR ${b.strike_rate}` };
    case 'most_wickets': return { value: String(w.wickets), sub: `${w.overs} ov · Econ ${w.economy ?? '-'} · Best ${w.best ?? '-'}` };
    case 'highest_scores': return { value: `${r.runs}${r.not_out ? '*' : ''}`, sub: `${r.balls} balls · ${r.fours}x4 · ${r.sixes}x6` };
    case 'best_bowling': return { value: `${r.wickets}/${r.runs}`, sub: `${r.overs} overs` };
    case 'most_sixes': return { value: String(b.sixes), sub: `${b.runs} runs · ${r.matches} M` };
    case 'most_fours': return { value: String(b.fours), sub: `${b.runs} runs · ${r.matches} M` };
    case 'best_strike_rate': return { value: String(b.strike_rate), sub: `${b.runs} runs off ${b.balls}` };
    case 'best_economy': return { value: String(w.economy ?? '-'), sub: `${w.overs} ov · ${w.wickets} wkts` };
    case 'player_of_match': return { value: String(r.awards), sub: `${r.awards === 1 ? 'award' : 'awards'}` };
  }
}

function Stats({ tid }: { tid: number }) {
  const [key, setKey] = useState<StatKey>('most_runs');
  const s = useApi<any>(`/tournaments/${tid}/stats`, { limit: 15 }, ['stats', 'standings']);
  const rows: any[] = s.data?.[key] || [];
  const tab = STAT_TABS.find((x) => x.value === key)!;
  const q = s.data?.qualification;
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingVertical: 10 }}>
        <Segmented scroll options={STAT_TABS} value={key} onChange={setKey} />
      </View>
      {s.loading && !s.data ? (
        <SkeletonList count={4} height={70} />
      ) : s.error && !s.data ? (
        <ErrorState message={s.error} onRetry={s.reload} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r, i) => `${r.id ?? r.player_id}-${r.match_id ?? ''}-${i}`}
          contentContainerStyle={{ padding: 16, paddingTop: 0, gap: 8, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={s.refreshing} onRefresh={s.refresh} tintColor={colors.green600} colors={[colors.green600]} />}
          ListHeaderComponent={
            key === 'best_strike_rate' && q ? <Text style={styles.note}>Minimum {q.strike_rate_min_balls} balls faced</Text>
              : key === 'best_economy' && q ? <Text style={styles.note}>Minimum {q.economy_min_balls} balls bowled</Text> : undefined
          }
          ListEmptyComponent={<EmptyState icon="stats-chart-outline" title="No stats yet" message="Leaderboards fill up as matches are played." />}
          renderItem={({ item: r, index }) => {
            const line = statLine(key, r);
            const pid = r.id ?? r.player_id;
            return (
              <Pressable style={[styles.leader, index === 0 && styles.leaderTop]} onPress={() => pid && router.push(`/player/${pid}`)}>
                <Text style={[styles.rank, index === 0 && { color: colors.gold }]}>{index + 1}</Text>
                <Avatar name={r.full_name} url={r.photo_url} size={index === 0 ? 48 : 38} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.leaderName, index === 0 && { color: colors.white }]} numberOfLines={1}>{r.full_name}</Text>
                  <Text style={[styles.leaderSub, index === 0 && { color: colors.grey300 }]} numberOfLines={1}>{r.team_name} · {line.sub}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.leaderValue, index === 0 && { color: colors.green500, fontSize: 30 }]}>{line.value}</Text>
                  <Text style={[styles.leaderUnit, index === 0 && { color: colors.grey300 }]}>{tab.unit}</Text>
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tab: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)' },
  tabActive: { backgroundColor: colors.white },
  tabText: { color: colors.grey300, fontFamily: fonts.semibold, fontSize: 13 },
  big: { fontFamily: fonts.display, fontSize: 24, color: colors.navy900, textTransform: 'uppercase' },
  body: { fontFamily: fonts.text, fontSize: 14, color: colors.grey700, lineHeight: 22 },
  champion: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.navy900, borderRadius: radius.lg, padding: 16 },
  championLabel: { color: colors.gold, fontFamily: fonts.semibold, fontSize: 12, textTransform: 'uppercase' },
  championName: { color: colors.white, fontFamily: fonts.display, fontSize: 22, textTransform: 'uppercase' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statBox: { width: '31%', flexGrow: 1, backgroundColor: colors.navy900, borderRadius: radius.md, paddingVertical: 12, alignItems: 'center' },
  statValue: { color: colors.white, fontFamily: fonts.display, fontSize: 26 },
  statLabel: { color: colors.grey300, fontFamily: fonts.medium, fontSize: 11, textTransform: 'uppercase' },
  linkCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: radius.lg, padding: 16 },
  linkText: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  note: { fontFamily: fonts.text, fontSize: 12, color: colors.muted, marginBottom: 8 },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.navy900, paddingHorizontal: 16, paddingVertical: 12 },
  groupTitle: { color: colors.white, fontFamily: fonts.display, fontSize: 22, textTransform: 'uppercase', letterSpacing: 0.5 },
  groupCount: { color: colors.grey300, fontFamily: fonts.medium, fontSize: 12, marginTop: 1 },
  groupBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.green500, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  groupBtnText: { color: colors.navy900, fontFamily: fonts.semibold, fontSize: 12 },
  groupEmpty: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 16 },
  groupEmptyText: { fontFamily: fonts.text, fontSize: 13, color: colors.muted },
  groupTeam: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 11, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  groupTeamName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  groupTeamSub: { fontFamily: fonts.text, fontSize: 12, color: colors.muted, marginTop: 1 },
  ptsPill: { alignItems: 'center', minWidth: 40, backgroundColor: colors.green50, borderRadius: radius.sm, paddingVertical: 4, paddingHorizontal: 6 },
  ptsValue: { fontFamily: fonts.display, fontSize: 18, color: colors.green700, lineHeight: 20 },
  ptsLabel: { fontFamily: fonts.semibold, fontSize: 9, color: colors.green700 },
  leader: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: radius.md, padding: 12 },
  leaderTop: { backgroundColor: colors.navy900, padding: 16 },
  rank: { width: 20, fontFamily: fonts.display, fontSize: 18, color: colors.grey500, textAlign: 'center' },
  leaderName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  leaderSub: { fontFamily: fonts.text, fontSize: 12, color: colors.muted },
  leaderValue: { fontFamily: fonts.display, fontSize: 24, color: colors.navy900 },
  leaderUnit: { fontFamily: fonts.medium, fontSize: 10, color: colors.muted, textTransform: 'uppercase' },
});
