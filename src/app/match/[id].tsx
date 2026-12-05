// Match centre: live scoreboard with commentary, full scorecard, squads and info.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { BallChip } from '@/components/BallChip';
import { Scoreboard } from '@/components/Scoreboard';
import { FanPoll, MatchPhotos, SponsorStrip, WhatsAppShare } from '@/components/Engage';
import { ErrorState, Skeleton, SkeletonList } from '@/components/States';
import { TeamLogo } from '@/components/TeamLogo';
import { Badge, Card, InfoRow, Segmented } from '@/components/ui';
import { formatDateTime, MATCH_STATUS, PLAYER_ROLE, shareText, STAGE } from '@/lib/format';
import { matchUrl } from '@/lib/engage';
import { useLiveMatch } from '@/lib/hooks';
import { useScorable } from '@/lib/scoring';
import { colors, fonts, radius } from '@/lib/theme';
import type { Innings, Snapshot, TeamRef } from '@/lib/types';

type Tab = 'live' | 'scorecard' | 'squads' | 'info';

export default function MatchScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const matchId = Number(id);
  const snap = useLiveMatch(matchId);
  const [tab, setTab] = useState<Tab | null>(null);
  const scorable = useScorable();

  // Pick the first tab once we know the match state.
  const status = snap.data?.match.status;
  useEffect(() => {
    if (status && !tab) setTab(status === 'scheduled' || status === 'cancelled' ? 'info' : 'live');
  }, [status, tab]);

  const share = () => {
    if (!snap.data) return;
    const card = { ...snap.data.match, innings: snap.data.innings };
    Share.share({ message: `${shareText(card)}\n${matchUrl(matchId)}\n\n${snap.data.tournament.name} · CJS Cricket` }).catch(() => {});
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen
        options={{
          title: snap.data ? `${snap.data.match.team_a?.short_name || 'TBD'} vs ${snap.data.match.team_b?.short_name || 'TBD'}` : 'Match Centre',
          headerRight: () => (
            <Pressable onPress={share} hitSlop={10} accessibilityLabel="Share score">
              <Ionicons name="share-social-outline" size={22} color={colors.white} />
            </Pressable>
          ),
        }}
      />
      {snap.loading && !snap.data ? (
        <View>
          <View style={{ backgroundColor: colors.navy900, padding: 16, gap: 12 }}>
            <Skeleton height={90} style={{ backgroundColor: colors.navy800 }} />
            <Skeleton height={30} style={{ backgroundColor: colors.navy800 }} />
          </View>
          <SkeletonList count={3} height={70} />
        </View>
      ) : snap.error && !snap.data ? (
        <ErrorState message={snap.error} onRetry={snap.reload} />
      ) : snap.data ? (
        <ScrollView
          stickyHeaderIndices={[1]}
          contentContainerStyle={{ paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={snap.refreshing} onRefresh={snap.refresh} tintColor={colors.white} colors={[colors.green600]} progressBackgroundColor={colors.white} />}>
          <Scoreboard snap={snap.data} />
          <View style={styles.tabs}>
            <Segmented
              options={[
                { value: 'live', label: 'Live' },
                { value: 'scorecard', label: 'Scorecard' },
                { value: 'squads', label: 'Squads' },
                { value: 'info', label: 'Info' },
              ]}
              value={tab || 'info'}
              onChange={(v) => setTab(v as Tab)}
            />
          </View>
          <View style={{ padding: 16, gap: 12 }}>
            <WhatsAppShare snap={snap.data} />
            <FanPoll snap={snap.data} />
            {tab === 'live' && <Commentary snap={snap.data} />}
            {tab === 'scorecard' && <Scorecard snap={snap.data} />}
            {tab === 'squads' && <Squads snap={snap.data} />}
            {(tab === 'info' || !tab) && <Info snap={snap.data} />}
            <MatchPhotos matchId={matchId} />
            <SponsorStrip />
          </View>
        </ScrollView>
      ) : null}
      {snap.data && scorable.ids.has(matchId) && snap.data.match.status !== 'cancelled' && (
        <ScoreBar status={snap.data.match.status} onPress={() => router.push(`/scoring/${matchId}`)} />
      )}
    </View>
  );
}

const teamOf = (s: Snapshot, id?: number | null): TeamRef | null =>
  !id ? null : s.match.team_a?.id === id ? s.match.team_a : s.match.team_b?.id === id ? s.match.team_b : null;

function Commentary({ snap }: { snap: Snapshot }) {
  const current = snap.innings[snap.innings.length - 1];
  const [count, setCount] = useState(60);
  if (!snap.commentary.length) {
    return (
      <Card style={{ alignItems: 'center', gap: 6, padding: 24 }}>
        <Ionicons name="mic-outline" size={28} color={colors.grey500} />
        <Text style={styles.muted}>Ball-by-ball commentary will appear here once play starts.</Text>
      </Card>
    );
  }
  return (
    <>
      {current && current.overs_timeline.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {[...current.overs_timeline].reverse().map((o) => (
            <View key={o.over} style={styles.overCard}>
              <Text style={styles.overTitle}>Over {o.over} · {o.runs} run{o.runs === 1 ? '' : 's'}</Text>
              <Text style={styles.overBowler} numberOfLines={1}>{o.bowler}</Text>
              <View style={{ flexDirection: 'row', gap: 4, marginTop: 6 }}>
                {o.balls.map((b, i) => <BallChip key={i} label={b} size={24} />)}
              </View>
            </View>
          ))}
        </ScrollView>
      )}
      <Card style={{ padding: 0 }}>
        {snap.commentary.slice(0, count).map((c, i) => {
          const prev = snap.commentary[i - 1];
          const inningsChange = prev && prev.innings !== c.innings;
          return (
            <View key={c.id ?? `${c.innings}-${c.over}-${i}`}>
              {(i === 0 || inningsChange) && (
                <Text style={styles.innHead}>
                  Innings {c.innings} · {teamOf(snap, snap.innings.find((x) => x.number === c.innings)?.batting_team_id)?.name || ''}
                </Text>
              )}
              <View style={[styles.comm, c.is_wicket && { backgroundColor: colors.red50 }, c.is_boundary && !c.is_wicket && { backgroundColor: '#f3f0ff' }]}>
                <View style={{ alignItems: 'center', width: 40, gap: 4 }}>
                  <Text style={styles.commOver}>{c.over}</Text>
                  <BallChip label={c.label} size={28} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.commText}>{c.text}</Text>
                  {!!c.note && <Text style={styles.commNote}>{c.note}</Text>}
                </View>
                <Text style={styles.commScore}>{c.score}</Text>
              </View>
            </View>
          );
        })}
        {snap.commentary.length > count && (
          <Pressable onPress={() => setCount((n) => n + 60)} style={{ padding: 14, alignItems: 'center' }}>
            <Text style={styles.link}>Show earlier balls</Text>
          </Pressable>
        )}
      </Card>
    </>
  );
}

function InningsCard({ snap, inn }: { snap: Snapshot; inn: Innings }) {
  const team = teamOf(snap, inn.batting_team_id);
  const yetToBat = (snap.squads[String(inn.batting_team_id)] || []).filter((p) => !inn.batting.some((b) => b.player_id === p.id));
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <View style={styles.innTitle}>
        <TeamLogo team={team} size={28} />
        <Text style={styles.innTeam} numberOfLines={1}>{team?.name}</Text>
        <Text style={styles.innScore}>{inn.runs}/{inn.wickets} <Text style={styles.innOvers}>({inn.overs})</Text></Text>
      </View>
      <View style={[styles.tr, styles.th]}>
        <Text style={[styles.thText, { flex: 1 }]}>Batter</Text>
        {['R', 'B', '4s', '6s', 'SR'].map((h) => <Text key={h} style={[styles.thText, h === 'SR' ? styles.wide : styles.td]}>{h}</Text>)}
      </View>
      {inn.batting.map((b) => (
        <Pressable key={b.player_id} style={styles.tr} onPress={() => router.push(`/player/${b.player_id}`)}>
          <View style={{ flex: 1 }}>
            <Text style={styles.bName} numberOfLines={1}>{b.name}{!b.is_out ? '*' : ''}</Text>
            <Text style={styles.dismissal} numberOfLines={1}>{b.dismissal}</Text>
          </View>
          <Text style={[styles.td, styles.strong]}>{b.runs}</Text>
          <Text style={styles.td}>{b.balls}</Text>
          <Text style={styles.td}>{b.fours}</Text>
          <Text style={styles.td}>{b.sixes}</Text>
          <Text style={styles.wide}>{b.strike_rate}</Text>
        </Pressable>
      ))}
      <View style={styles.tr}>
        <Text style={[styles.bName, { flex: 1 }]}>Extras</Text>
        <Text style={styles.extras}>{inn.extras.total} (wd {inn.extras.wd}, nb {inn.extras.nb}, b {inn.extras.b}, lb {inn.extras.lb})</Text>
      </View>
      <View style={[styles.tr, { backgroundColor: colors.grey50 }]}>
        <Text style={[styles.bName, { flex: 1, fontFamily: fonts.bold }]}>Total</Text>
        <Text style={styles.extras}>{inn.runs}/{inn.wickets} ({inn.overs} ov, RR {inn.run_rate})</Text>
      </View>
      {yetToBat.length > 0 && !inn.is_closed && (
        <Text style={styles.ytb}>Yet to bat: {yetToBat.map((p) => p.full_name).join(', ')}</Text>
      )}

      <View style={[styles.tr, styles.th, { marginTop: 8 }]}>
        <Text style={[styles.thText, { flex: 1 }]}>Bowler</Text>
        {['O', 'M', 'R', 'W', 'Econ'].map((h) => <Text key={h} style={[styles.thText, h === 'Econ' ? styles.wide : styles.td]}>{h}</Text>)}
      </View>
      {inn.bowling.map((b) => (
        <Pressable key={b.player_id} style={styles.tr} onPress={() => router.push(`/player/${b.player_id}`)}>
          <Text style={[styles.bName, { flex: 1 }]} numberOfLines={1}>{b.name}</Text>
          <Text style={styles.td}>{b.overs}</Text>
          <Text style={styles.td}>{b.maidens}</Text>
          <Text style={styles.td}>{b.runs}</Text>
          <Text style={[styles.td, styles.strong]}>{b.wickets}</Text>
          <Text style={styles.wide}>{b.economy ?? '-'}</Text>
        </Pressable>
      ))}

      {inn.fall_of_wickets.length > 0 && (
        <View style={{ padding: 12, gap: 4 }}>
          <Text style={styles.fowTitle}>Fall of wickets</Text>
          <Text style={styles.fow}>
            {inn.fall_of_wickets.map((f) => `${f.runs}-${f.wicket} (${f.name}, ${f.overs})`).join(' · ')}
          </Text>
        </View>
      )}
    </Card>
  );
}

function Scorecard({ snap }: { snap: Snapshot }) {
  const [sel, setSel] = useState(snap.innings.length ? snap.innings[snap.innings.length - 1].number : 1);
  if (!snap.innings.length) return <Card><Text style={styles.muted}>The scorecard will appear once the match starts.</Text></Card>;
  const inn = snap.innings.find((i) => i.number === sel) || snap.innings[0];
  return (
    <>
      {snap.innings.length > 1 && (
        <Segmented
          options={snap.innings.map((i) => ({ value: i.number, label: teamOf(snap, i.batting_team_id)?.short_name || `Innings ${i.number}` }))}
          value={inn.number}
          onChange={setSel}
        />
      )}
      <InningsCard snap={snap} inn={inn} />
    </>
  );
}

function Squads({ snap }: { snap: Snapshot }) {
  const teams = [snap.match.team_a, snap.match.team_b].filter(Boolean) as TeamRef[];
  const [sel, setSel] = useState(teams[0]?.id ?? 0);
  const team = teams.find((t) => t.id === sel) || teams[0];
  const squad = useMemo(() => (team ? snap.squads[String(team.id)] || [] : []), [snap.squads, team]);
  if (!team) return <Card><Text style={styles.muted}>Teams not decided yet.</Text></Card>;
  return (
    <>
      <Segmented options={teams.map((t) => ({ value: t.id, label: t.short_name || t.name }))} value={team.id} onChange={setSel} />
      <Card style={{ padding: 0 }}>
        <Pressable style={styles.squadHead} onPress={() => router.push(`/team/${team.id}`)}>
          <TeamLogo team={team} size={34} />
          <Text style={styles.innTeam}>{team.name}</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.grey500} />
        </Pressable>
        {squad.map((p) => (
          <Pressable key={p.id} style={styles.squadRow} onPress={() => router.push(`/player/${p.id}`)}>
            <Avatar name={p.full_name} url={p.photo_url} size={38} />
            <View style={{ flex: 1 }}>
              <Text style={styles.bName}>
                {p.full_name}
                {team.captain_id === p.id ? '  (C)' : team.vice_captain_id === p.id ? '  (VC)' : ''}
              </Text>
              <Text style={styles.dismissal}>{PLAYER_ROLE[p.role || ''] || p.role}{p.jersey_number != null ? ` · #${p.jersey_number}` : ''}</Text>
            </View>
          </Pressable>
        ))}
        {!squad.length && <Text style={[styles.muted, { padding: 14 }]}>Squad not announced.</Text>}
      </Card>
    </>
  );
}

function Info({ snap }: { snap: Snapshot }) {
  const m = snap.match;
  const toss = teamOf(snap, m.toss_winner_id);
  const mvp = snap.mvp || [];
  const potmPts = m.player_of_match ? mvp.find((r) => r.player_id === m.player_of_match!.id)?.points ?? null : null;
  return (
    <>
    <Card>
      <InfoRow icon="trophy-outline" label="Tournament" value={snap.tournament.name} />
      <InfoRow icon="flag-outline" label="Match" value={`${m.match_no ? `Match ${m.match_no} · ` : ''}${STAGE[m.stage] || m.stage}${m.group_name ? ` · ${m.group_name}` : ''}`} />
      <InfoRow icon="calendar-outline" label="Date & time (IST)" value={formatDateTime(m.scheduled_at)} />
      <InfoRow icon="location-outline" label="Venue" value={m.venue || 'To be announced'} />
      <InfoRow icon="speedometer-outline" label="Overs" value={`${m.overs} overs per side`} />
      <InfoRow icon="information-circle-outline" label="Status" value={<Badge text={MATCH_STATUS[m.status] || m.status} tone={m.status === 'completed' ? 'green' : m.status === 'scheduled' ? 'navy' : 'red'} style={{ marginTop: 4 }} />} />
      {toss && <InfoRow icon="disc-outline" label="Toss" value={`${toss.name} chose to ${m.toss_decision}`} />}
      {!!m.result_text && <InfoRow icon="ribbon-outline" label="Result" value={m.result_text} />}
      {m.player_of_match && (
        <Pressable onPress={() => router.push(`/player/${m.player_of_match!.id}`)}>
          <InfoRow
            icon="star-outline"
            label={m.player_of_match_auto ? 'Player of the match (MVP points)' : 'Player of the match'}
            value={`${m.player_of_match.full_name}${potmPts != null ? ` · ${potmPts} pts` : ''}`}
          />
        </Pressable>
      )}
      {m.scorer && <InfoRow icon="clipboard-outline" label="Scorer" value={m.scorer.name} />}
    </Card>
    {mvp.length > 0 && (
      <Card style={{ marginTop: 12, padding: 0, overflow: 'hidden' }}>
        <View style={styles.mvpHead}>
          <Text style={[styles.mvpTitle, { flex: 1 }]}>MVP points</Text>
          <Text style={styles.mvpCol}>Bat</Text><Text style={styles.mvpCol}>Bowl</Text><Text style={styles.mvpCol}>Field</Text><Text style={[styles.mvpCol, styles.mvpTotal]}>Total</Text>
        </View>
        {mvp.map((r, i) => (
          <Pressable key={r.player_id} onPress={() => router.push(`/player/${r.player_id}`)} style={styles.mvpRow}>
            <Text style={styles.mvpName} numberOfLines={1}>{i + 1}. {r.name}</Text>
            <Text style={styles.mvpCol}>{r.batting}</Text><Text style={styles.mvpCol}>{r.bowling}</Text><Text style={styles.mvpCol}>{r.fielding}</Text>
            <Text style={[styles.mvpCol, styles.mvpTotal]}>{r.points}</Text>
          </Pressable>
        ))}
        <Text style={styles.mvpNote}>10 runs = 1 point plus a strike-rate bonus. Wickets 1.5 to 2.5 by batting position, with bonuses for hauls, economy and maidens. Catch or stumping 0.75, run out 1.</Text>
      </Card>
    )}
    </>
  );
}

/** Scorers and admins: the way into the scoring screen for this match. */
function ScoreBar({ status, onPress }: { status: string; onPress: () => void }) {
  const label = status === 'scheduled' ? 'Start match & score'
    : status === 'live' || status === 'innings_break' ? 'Update score'
      : 'Open scoring (correct result)';
  const icon = status === 'scheduled' ? 'play-circle' : status === 'live' || status === 'innings_break' ? 'create' : 'construct';
  return (
    <View style={styles.scoreBar}>
      <Pressable onPress={onPress} style={({ pressed }) => [styles.scoreBtn, status === 'completed' || status === 'abandoned' ? styles.scoreBtnQuiet : null, pressed && { opacity: 0.85 }]}>
        <Ionicons name={icon as any} size={20} color={status === 'completed' || status === 'abandoned' ? colors.navy900 : colors.white} />
        <Text style={[styles.scoreBtnText, (status === 'completed' || status === 'abandoned') && { color: colors.navy900 }]}>{label}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  scoreBar: { padding: 12, paddingBottom: 20, backgroundColor: colors.white, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  scoreBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.green600, borderRadius: radius.md, paddingVertical: 14 },
  scoreBtnQuiet: { backgroundColor: colors.grey100 },
  scoreBtnText: { color: colors.white, fontFamily: fonts.bold, fontSize: 15 },
  tabs: { backgroundColor: colors.bg, paddingHorizontal: 16, paddingVertical: 10 },
  muted: { fontFamily: fonts.text, fontSize: 14, color: colors.muted, textAlign: 'center' },
  link: { fontFamily: fonts.semibold, color: colors.green600 },
  overCard: { backgroundColor: colors.white, borderRadius: radius.md, padding: 10, minWidth: 180 },
  overTitle: { fontFamily: fonts.semibold, fontSize: 12, color: colors.navy900 },
  overBowler: { fontFamily: fonts.text, fontSize: 11, color: colors.muted },
  innHead: { fontFamily: fonts.semibold, fontSize: 12, color: colors.white, backgroundColor: colors.navy800, paddingHorizontal: 12, paddingVertical: 6, textTransform: 'uppercase' },
  comm: { flexDirection: 'row', gap: 10, padding: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, alignItems: 'center' },
  commOver: { fontFamily: fonts.semibold, fontSize: 12, color: colors.grey700 },
  commText: { fontFamily: fonts.text, fontSize: 14, color: colors.text },
  commNote: { fontFamily: fonts.text, fontSize: 12, color: colors.muted, marginTop: 2, fontStyle: 'italic' },
  commScore: { fontFamily: fonts.display, fontSize: 16, color: colors.navy900 },
  innTitle: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.navy900, padding: 12 },
  innTeam: { flex: 1, fontFamily: fonts.display, fontSize: 18, color: colors.white, textTransform: 'uppercase' },
  innScore: { fontFamily: fonts.display, fontSize: 22, color: colors.white },
  innOvers: { fontFamily: fonts.text, fontSize: 12, color: colors.grey300 },
  tr: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  th: { backgroundColor: colors.grey50, paddingVertical: 6 },
  thText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.muted, textTransform: 'uppercase' },
  td: { width: 30, textAlign: 'right', fontFamily: fonts.medium, fontSize: 13, color: colors.grey700 },
  wide: { width: 50, textAlign: 'right', fontFamily: fonts.medium, fontSize: 13, color: colors.grey700 },
  strong: { fontFamily: fonts.bold, color: colors.navy900 },
  bName: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  dismissal: { fontFamily: fonts.text, fontSize: 12, color: colors.muted },
  extras: { fontFamily: fonts.medium, fontSize: 12, color: colors.grey700 },
  ytb: { fontFamily: fonts.text, fontSize: 12, color: colors.muted, padding: 12 },
  fowTitle: { fontFamily: fonts.semibold, fontSize: 12, color: colors.grey700, textTransform: 'uppercase' },
  fow: { fontFamily: fonts.text, fontSize: 12, color: colors.muted, lineHeight: 18 },
  squadHead: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, backgroundColor: colors.navy900, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  squadRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  mvpHead: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.navy900, paddingHorizontal: 14, paddingVertical: 10 },
  mvpTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.white, textTransform: 'uppercase' },
  mvpRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  mvpName: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  mvpCol: { width: 44, textAlign: 'right', fontFamily: fonts.text, fontSize: 13, color: colors.grey600 },
  mvpTotal: { fontFamily: fonts.bold, color: colors.green600 },
  mvpNote: { fontFamily: fonts.text, fontSize: 11, color: colors.muted, padding: 12 },
});
