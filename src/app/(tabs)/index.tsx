// Home dashboard: tournament header, live scores, upcoming, results, table, teams, sponsors, news.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { MatchCard } from '@/components/MatchCard';
import { GroupStrip } from '@/components/GroupStrip';
import { PointsTable, splitTables, type StandingsTable } from '@/components/PointsTable';
import { SectionHeader } from '@/components/SectionHeader';
import { SponsorCarousel } from '@/components/SponsorCarousel';
import { EmptyState, ErrorState, Skeleton, SkeletonList } from '@/components/States';
import { TabHeader } from '@/components/TabHeader';
import { TournamentPicker } from '@/components/TournamentPicker';
import { useTournament } from '@/lib/tournament';
import { useScorable } from '@/lib/scoring';
import { TeamLogo } from '@/components/TeamLogo';
import { Card } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { applyTicker, useApi, useCardTicker } from '@/lib/hooks';
import { colors, fonts, radius } from '@/lib/theme';
import type { MatchCard as Match, Sponsor } from '@/lib/types';

type Home = {
  tournament: any;
  announcements: { id: number; title: string; body: string; published_at: string }[];
  sponsors: Sponsor[];
  live: Match[];
  upcoming: Match[];
  recent: Match[];
};
type Points = { qualifiers_per_group: number; tables: StandingsTable[] };

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const sel = useTournament();
  const scorable = useScorable();
  const home = useApi<Home>(sel.resolved ? '/home' : null, sel.tid ? { tournamentId: sel.tid } : undefined, ['matches', 'tournaments', 'sponsors', 'announcements', 'banners', 'teams']);
  const tid = home.data?.tournament?.id;
  const points = useApi<Points>(tid ? `/tournaments/${tid}/points-table` : null, undefined, ['standings', 'matches', 'groups']);

  useCardTicker(
    home,
    (d) => [...d.live, ...d.upcoming, ...d.recent],
    (d, t) => ({ ...d, live: applyTicker(d.live, t) || d.live, upcoming: applyTicker(d.upcoming, t) || d.upcoming }),
  );

  const onRefresh = () => {
    home.refresh();
    points.refetch();
  };

  const t = home.data?.tournament;
  const cardWidth = Math.min(width - 32, 420);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TabHeader title={t?.short_name || 'CJS Cricket'} subtitle={t?.name || 'Chopanekda Jain Samaj'} right={<TournamentPicker />} />
      {home.loading && !home.data ? (
        <View>
          <View style={{ padding: 16, gap: 10 }}>
            <Skeleton height={120} />
          </View>
          <SkeletonList count={2} />
        </View>
      ) : home.error && !home.data ? (
        <ErrorState message={home.error} onRetry={home.reload} />
      ) : !home.data ? null : (
        <ScrollView
          contentContainerStyle={{ paddingBottom: 32 }}
          refreshControl={<RefreshControl refreshing={home.refreshing} onRefresh={onRefresh} tintColor={colors.green600} colors={[colors.green600]} />}>
          {t ? (
            <View style={styles.hero}>
              {!!(t.edition || t.year) && (
                <View style={styles.editionChip}>
                  <Ionicons name="trophy" size={12} color={colors.gold} />
                  <Text style={styles.edition}>
                    {[t.edition ? (/^\d+$/.test(String(t.edition)) ? `Edition ${t.edition}` : t.edition) : null, t.year].filter(Boolean).join(' · ')}
                  </Text>
                </View>
              )}
              {!!t.short_name && t.short_name !== t.name ? null : <Text style={styles.heroTitle}>{t.name}</Text>}
              <View style={styles.heroMeta}>
                <Ionicons name="calendar-outline" size={14} color={colors.grey300} />
                <Text style={styles.heroMetaText}>{formatDate(t.start_date)} – {formatDate(t.end_date)}</Text>
              </View>
              {!!t.venue && (
                <View style={styles.heroMeta}>
                  <Ionicons name="location-outline" size={14} color={colors.grey300} />
                  <Text style={styles.heroMetaText} numberOfLines={1}>{t.venue}</Text>
                </View>
              )}
              <View style={styles.stats}>
                <Stat label="Teams" value={t.summary?.teams} />
                <Stat label="Matches" value={t.summary?.matches} />
                <Stat label="Played" value={t.summary?.completed} />
                <Stat label="Live" value={t.summary?.live} live />
              </View>
              {scorable.isStaff && (
                <Pressable
                  style={({ pressed }) => [styles.scorer, pressed && { opacity: 0.85 }]}
                  onPress={() => router.push('/score')}
                  accessibilityRole="button"
                  accessibilityLabel="Open scorer desk">
                  <View style={styles.scorerIcon}>
                    <Ionicons name="clipboard" size={18} color={colors.navy900} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.scorerTitle}>Scorer desk</Text>
                    <Text style={styles.scorerSub} numberOfLines={1}>
                      {scorable.live ? `${scorable.live} live · ` : ''}{scorable.toStart} to start · tap to score
                    </Text>
                  </View>
                  {scorable.live > 0 && (
                    <View style={styles.scorerLive}>
                      <View style={styles.scorerDot} />
                      <Text style={styles.scorerLiveText}>LIVE</Text>
                    </View>
                  )}
                  <Ionicons name="chevron-forward" size={18} color={colors.gold} />
                </Pressable>
              )}
              {t.champion && (
                <Pressable style={styles.champion} onPress={() => router.push(`/team/${t.champion.id}`)}>
                  <Ionicons name="trophy" size={20} color={colors.gold} />
                  <TeamLogo team={t.champion} size={28} />
                  <Text style={styles.championText}>Champions: {t.champion.name}</Text>
                </Pressable>
              )}
            </View>
          ) : (
            <EmptyState icon="trophy-outline" title="No tournament yet" message="Check back soon for the next season." />
          )}

          {home.data.live.length > 0 && (
            <View style={styles.section}>
              <SectionHeader title="Live now" action="All" onAction={() => router.push({ pathname: '/matches', params: { status: 'live' } })} />
              <FlatList
                horizontal
                data={home.data.live}
                keyExtractor={(m) => String(m.id)}
                showsHorizontalScrollIndicator={false}
                snapToInterval={cardWidth + 12}
                decelerationRate="fast"
                contentContainerStyle={{ gap: 12 }}
                renderItem={({ item }) => (
                  <View style={{ width: home.data!.live.length === 1 ? width - 32 : cardWidth }}>
                    <MatchCard match={item} big />
                  </View>
                )}
              />
            </View>
          )}

          {home.data.announcements.length > 0 && (
            <View style={styles.section}>
              <SectionHeader title="Announcements" />
              <View style={{ gap: 10 }}>
                {home.data.announcements.slice(0, 3).map((a) => (
                  <Card key={a.id} style={styles.announce}>
                    <View style={styles.announceIcon}><Ionicons name="megaphone" size={16} color={colors.green600} /></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.announceTitle}>{a.title}</Text>
                      <Text style={styles.announceBody}>{a.body}</Text>
                      <Text style={styles.announceDate}>{formatDate(a.published_at)}</Text>
                    </View>
                  </Card>
                ))}
              </View>
            </View>
          )}

          <View style={styles.section}>
            <SectionHeader title="Upcoming" action="Fixtures" onAction={() => router.push({ pathname: '/matches', params: { status: 'upcoming' } })} />
            {home.data.upcoming.length ? (
              <FlatList
                horizontal
                data={home.data.upcoming}
                keyExtractor={(m) => String(m.id)}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 12 }}
                renderItem={({ item }) => <View style={{ width: Math.min(width * 0.8, 340) }}><MatchCard match={item} /></View>}
              />
            ) : (
              <Card><Text style={styles.muted}>No upcoming matches scheduled.</Text></Card>
            )}
          </View>

          {home.data.recent.length > 0 && (
            <View style={styles.section}>
              <SectionHeader title="Recent results" action="All results" onAction={() => router.push({ pathname: '/matches', params: { status: 'completed' } })} />
              <View style={{ gap: 12 }}>
                {home.data.recent.slice(0, 3).map((m) => <MatchCard key={m.id} match={m} />)}
              </View>
            </View>
          )}

          {!!points.data?.tables.length && (() => {
            const st = splitTables(points.data.tables);
            const allTeams = points.data.tables.flatMap((g) => g.rows);
            return (
              <>
                {st.groups.length > 0 && (
                  <View style={styles.section}>
                    <SectionHeader title="Groups" action="Details" onAction={() => router.push({ pathname: '/tournament', params: { section: 'groups' } })} />
                    <GroupStrip groups={st.groups} unassigned={st.unassigned} />
                  </View>
                )}

                {allTeams.length > 0 && (
                  <View style={styles.section}>
                    <SectionHeader title="Teams" action="All teams" onAction={() => router.push('/teams')} />
                    <FlatList
                      horizontal
                      data={allTeams}
                      keyExtractor={(r) => String(r.team_id)}
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 14 }}
                      renderItem={({ item }) => (
                        <Pressable style={styles.teamChip} onPress={() => router.push(`/team/${item.team_id}`)}>
                          <TeamLogo team={item} size={56} />
                          <Text style={styles.teamChipName} numberOfLines={2}>{item.name}</Text>
                        </Pressable>
                      )}
                    />
                  </View>
                )}

                {st.visible.length > 0 && (
                  <View style={styles.section}>
                    <SectionHeader title="Points table" action="Full table" onAction={() => router.push({ pathname: '/tournament', params: { section: 'points' } })} />
                    <View style={{ gap: 12 }}>
                      {st.visible.map((g) => (
                        <PointsTable key={g.group_id ?? 'all'} title={g.group_name} rows={g.rows} qualifiers={st.groups.length ? points.data!.qualifiers_per_group : 0} compact />
                      ))}
                    </View>
                  </View>
                )}
              </>
            );
          })()}

          {home.data.sponsors.length > 0 && (
            <View style={styles.section}>
              <SectionHeader title="Our sponsors" action="All" onAction={() => router.push('/sponsors')} />
              <SponsorCarousel sponsors={home.data.sponsors} />
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

function Stat({ label, value, live }: { label: string; value?: number; live?: boolean }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, live && !!value && { color: colors.live }]}>{value ?? 0}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.navy900, paddingHorizontal: 16, paddingBottom: 20, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, gap: 6 },
  editionChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start',
    backgroundColor: 'rgba(253,204,4,0.14)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 2,
  },
  edition: { color: colors.gold, fontFamily: fonts.semibold, fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 },
  heroTitle: { color: colors.white, fontFamily: fonts.display, fontSize: 26, lineHeight: 28, textTransform: 'uppercase' },
  heroMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroMetaText: { color: colors.grey300, fontFamily: fonts.text, fontSize: 13, flex: 1 },
  stats: { flexDirection: 'row', backgroundColor: colors.navy800, borderRadius: radius.md, paddingVertical: 10, marginTop: 10 },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { color: colors.white, fontFamily: fonts.display, fontSize: 24 },
  statLabel: { color: colors.grey500, fontFamily: fonts.medium, fontSize: 11, textTransform: 'uppercase' },
  champion: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(233,185,73,0.15)', borderRadius: radius.md, padding: 10, marginTop: 8 },
  championText: { color: colors.gold, fontFamily: fonts.display, fontSize: 18, textTransform: 'uppercase', flex: 1 },
  section: { paddingHorizontal: 16, marginTop: 22 },
  scorer: {
    flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10,
    backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(253,204,4,0.35)',
    borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10,
  },
  scorerIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  scorerTitle: { color: colors.white, fontFamily: fonts.bold, fontSize: 15 },
  scorerSub: { color: colors.grey300, fontFamily: fonts.medium, fontSize: 12, marginTop: 1 },
  scorerLive: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.live, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  scorerDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.white },
  scorerLiveText: { color: colors.white, fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.5 },
  announce: { flexDirection: 'row', gap: 12 },
  announceIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.green50, alignItems: 'center', justifyContent: 'center' },
  announceTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  announceBody: { fontFamily: fonts.text, fontSize: 13, color: colors.grey700, marginTop: 2 },
  announceDate: { fontFamily: fonts.text, fontSize: 11, color: colors.muted, marginTop: 6 },
  muted: { fontFamily: fonts.text, color: colors.muted },
  teamChip: { width: 76, alignItems: 'center', gap: 6 },
  teamChipName: { fontFamily: fonts.medium, fontSize: 11, color: colors.text, textAlign: 'center' },
});
