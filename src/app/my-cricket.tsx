// My cricket: the player record a captain added with this account's mobile number,
// with quick stats and the matches of that player's teams.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { MatchCard } from '@/components/MatchCard';
import { EmptyState, ErrorState, SkeletonList } from '@/components/States';
import { Button } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/hooks';
import { colors, fonts, radius, shadow } from '@/lib/theme';
import type { MatchCard as Match } from '@/lib/types';

type MyPlayer = {
  player: null | {
    id: number; full_name: string; photo_url: string | null; role: string;
    teams: { id: number; name: string; tournament_name: string; is_captain: boolean }[];
    stats?: { overall?: { matches?: number; batting?: any; bowling?: any } };
  };
  matches?: Match[];
};

const DONE = ['completed', 'abandoned', 'cancelled'];

export default function MyCricketScreen() {
  const { user } = useAuth();
  const q = useApi<MyPlayer>(user ? '/me/player' : null, undefined, ['matches', 'players', 'teams', 'stats']);

  if (!user) {
    return <EmptyState icon="person-outline" title="Log in first" message="Log in with the mobile number your captain added you with." action="Log in" onAction={() => router.push('/auth/login')} />;
  }
  if (q.loading) return <View style={{ padding: 16 }}><SkeletonList count={3} /></View>;
  if (q.error) return <ErrorState message={q.error} onRetry={q.reload} />;

  const p = q.data?.player;
  if (!p) {
    return (
      <EmptyState
        icon="person-add-outline"
        title="No player profile yet"
        message={user.mobile
          ? `No team has added a player with ${user.mobile}. Ask your captain to add you with this mobile number.`
          : 'Add your mobile number to your profile. Your captain must add you to the team with the same number.'}
        action={user.mobile ? undefined : 'Edit profile'}
        onAction={user.mobile ? undefined : () => router.push('/profile/edit')}
      />
    );
  }

  const o = p.stats?.overall || {};
  const bat = o.batting || {};
  const bowl = o.bowling || {};
  const matches = q.data?.matches || [];
  const upcoming = matches.filter((m) => !DONE.includes(m.status));
  const played = matches.filter((m) => DONE.includes(m.status)).reverse();
  const tiles: [string, string | number][] = [
    ['Matches', o.matches ?? 0], ['Runs', bat.runs ?? 0], ['Wickets', bowl.wickets ?? 0],
    ['Highest', bat.highest != null ? `${bat.highest}${bat.highest_not_out ? '*' : ''}` : '-'], ['Strike rate', bat.strike_rate ?? '-'],
    ['Economy', bowl.economy ?? '-'],
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={q.refreshing} onRefresh={q.refresh} />}>
      <View style={styles.card}>
        <View style={styles.head}>
          <Avatar name={p.full_name} url={p.photo_url} size={60} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.name}>{p.full_name}</Text>
            {p.teams.map((t) => (
              <Text key={t.id} style={styles.meta} numberOfLines={1}>
                {t.name}{t.is_captain ? ' (C)' : ''} · {t.tournament_name}
              </Text>
            ))}
          </View>
        </View>
        <View style={styles.tiles}>
          {tiles.map(([label, value]) => (
            <View key={label} style={styles.tile}>
              <Text style={styles.tileValue}>{value}</Text>
              <Text style={styles.tileLabel}>{label}</Text>
            </View>
          ))}
        </View>
        <Button title="Full statistics" icon="stats-chart-outline" variant="secondary" onPress={() => router.push(`/player/${p.id}`)} />
      </View>

      <Section icon="calendar-outline" title="My upcoming matches" empty="No upcoming matches." list={upcoming} />
      <Section icon="ribbon-outline" title="My results" empty="No matches played yet." list={played} />
    </ScrollView>
  );
}

function Section({ icon, title, empty, list }: { icon: keyof typeof Ionicons.glyphMap; title: string; empty: string; list: Match[] }) {
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.sectionHead}>
        <Ionicons name={icon} size={18} color={colors.navy800} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {list.length ? list.map((m) => <MatchCard key={m.id} match={m} />) : <Text style={styles.empty}>{empty}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, gap: 14, ...shadow },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  name: { fontFamily: fonts.display, fontSize: 24, color: colors.navy900, textTransform: 'uppercase' },
  meta: { fontFamily: fonts.text, fontSize: 13, color: colors.muted },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: '31.5%', backgroundColor: colors.grey50, borderRadius: radius.md, paddingVertical: 10, alignItems: 'center' },
  tileValue: { fontFamily: fonts.display, fontSize: 22, color: colors.green600 },
  tileLabel: { fontFamily: fonts.text, fontSize: 12, color: colors.muted },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontFamily: fonts.display, fontSize: 20, color: colors.navy900, textTransform: 'uppercase' },
  empty: { fontFamily: fonts.text, fontSize: 14, color: colors.muted, paddingHorizontal: 4 },
});
