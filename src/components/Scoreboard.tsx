// CricHeroes-style live header for a match: score, overs, chase maths, batters, bowler, recent balls.
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { formatDateTime, isLive, MATCH_STATUS, STAGE } from '@/lib/format';
import { colors, fonts, radius } from '@/lib/theme';
import type { BatRow, Snapshot, TeamRef } from '@/lib/types';
import { BallChip } from './BallChip';
import { TeamLogo } from './TeamLogo';
import { LiveBadge } from './ui';

function teamById(snap: Snapshot, id?: number | null): TeamRef | null {
  if (!id) return null;
  return snap.match.team_a?.id === id ? snap.match.team_a : snap.match.team_b?.id === id ? snap.match.team_b : null;
}

function TeamScore({ snap, team, align }: { snap: Snapshot; team: TeamRef | null; align: 'left' | 'right' }) {
  const inn = snap.innings.find((i) => i.batting_team_id === team?.id);
  const batting = isLive(snap.match.status) && snap.live?.batting_team_id === team?.id;
  return (
    <View style={[styles.side, align === 'right' && { alignItems: 'flex-end' }]}>
      <TeamLogo team={team} size={46} />
      <Text style={[styles.teamName, align === 'right' && { textAlign: 'right' }]} numberOfLines={2}>
        {team?.name || 'TBD'}
      </Text>
      {inn ? (
        <Text style={[styles.sideScore, !batting && isLive(snap.match.status) && { color: colors.grey300 }]}>
          {inn.runs}/{inn.wickets}
          <Text style={styles.sideOvers}> ({inn.overs})</Text>
        </Text>
      ) : (
        <Text style={styles.yetToBat}>{snap.match.status === 'scheduled' ? '' : 'Yet to bat'}</Text>
      )}
    </View>
  );
}

function BatterLine({ b, onStrike }: { b: BatRow | null; onStrike?: boolean }) {
  if (!b) return null;
  return (
    <View style={styles.tRow}>
      <Text style={[styles.tName, { flex: 1 }]} numberOfLines={1}>
        {b.name}{onStrike ? ' *' : ''}
      </Text>
      <Text style={[styles.tCell, styles.tStrong]}>{b.runs}</Text>
      <Text style={styles.tCell}>{b.balls}</Text>
      <Text style={styles.tCell}>{b.fours}</Text>
      <Text style={styles.tCell}>{b.sixes}</Text>
      <Text style={[styles.tCell, { width: 52 }]}>{b.strike_rate?.toFixed?.(1) ?? b.strike_rate}</Text>
    </View>
  );
}

export function Scoreboard({ snap }: { snap: Snapshot }) {
  const m = snap.match;
  const live = snap.live;
  const isOn = isLive(m.status);
  const stage = m.stage === 'group' && m.group_name ? m.group_name : STAGE[m.stage] || m.stage;
  const tossTeam = teamById(snap, m.toss_winner_id);

  let status = '';
  if (m.result_text) status = m.result_text;
  else if (live?.target && live.runs_needed != null && live.balls_left != null) {
    const team = teamById(snap, live.batting_team_id);
    status = `${team?.short_name || team?.name || 'Batting side'} need ${live.runs_needed} run${live.runs_needed === 1 ? '' : 's'} off ${live.balls_left} ball${live.balls_left === 1 ? '' : 's'}`;
  } else if (m.status === 'innings_break') status = 'Innings break';
  else if (tossTeam && m.toss_decision) status = `${tossTeam.name} won the toss and chose to ${m.toss_decision}`;
  else if (m.status === 'scheduled') status = formatDateTime(m.scheduled_at);
  else status = MATCH_STATUS[m.status] || m.status;

  return (
    <View style={styles.wrap}>
      <View style={styles.metaRow}>
        <Text style={styles.meta} numberOfLines={1}>
          {m.match_no ? `Match ${m.match_no} · ` : ''}{stage} · {m.overs} overs
        </Text>
        {isOn && <LiveBadge label={m.status === 'innings_break' ? 'BREAK' : 'LIVE'} />}
      </View>

      <View style={styles.teams}>
        <TeamScore snap={snap} team={m.team_a} align="left" />
        <Text style={styles.vs}>VS</Text>
        <TeamScore snap={snap} team={m.team_b} align="right" />
      </View>

      <View style={[styles.statusBox, m.result_text && !isOn ? { backgroundColor: 'rgba(22,179,91,0.18)' } : null]}>
        <Text style={[styles.status, m.result_text && !isOn ? { color: colors.green500 } : null]}>{status}</Text>
      </View>

      {live && (
        <>
          <View style={styles.rates}>
            <Rate label="CRR" value={live.crr?.toFixed(2)} />
            {live.target ? <Rate label="Target" value={String(live.target)} /> : null}
            {live.rrr != null ? <Rate label="RRR" value={live.rrr.toFixed(2)} /> : null}
            <Rate label="P'ship" value={`${live.partnership.runs} (${live.partnership.balls})`} />
          </View>

          <View style={styles.table}>
            <View style={styles.tRow}>
              <Text style={[styles.tHead, { flex: 1 }]}>Batter</Text>
              {['R', 'B', '4s', '6s'].map((h) => <Text key={h} style={[styles.tHead, styles.tCell]}>{h}</Text>)}
              <Text style={[styles.tHead, styles.tCell, { width: 52 }]}>SR</Text>
            </View>
            <BatterLine b={live.striker} onStrike />
            <BatterLine b={live.non_striker} />
            {!live.striker && !live.non_striker && <Text style={styles.waiting}>Waiting for the next batter...</Text>}
            <View style={[styles.tRow, { marginTop: 8 }]}>
              <Text style={[styles.tHead, { flex: 1 }]}>Bowler</Text>
              {['O', 'M', 'R', 'W'].map((h) => <Text key={h} style={[styles.tHead, styles.tCell]}>{h}</Text>)}
              <Text style={[styles.tHead, styles.tCell, { width: 52 }]}>Econ</Text>
            </View>
            {live.bowler ? (
              <View style={styles.tRow}>
                <Text style={[styles.tName, { flex: 1 }]} numberOfLines={1}>{live.bowler.name}</Text>
                <Text style={styles.tCell}>{live.bowler.overs}</Text>
                <Text style={styles.tCell}>{live.bowler.maidens}</Text>
                <Text style={styles.tCell}>{live.bowler.runs}</Text>
                <Text style={[styles.tCell, styles.tStrong]}>{live.bowler.wickets}</Text>
                <Text style={[styles.tCell, { width: 52 }]}>{live.bowler.economy ?? '-'}</Text>
              </View>
            ) : (
              <Text style={styles.waiting}>New over coming up...</Text>
            )}
          </View>

          <View style={styles.ballsRow}>
            <Ionicons name="time-outline" size={14} color={colors.grey300} />
            <Text style={styles.ballsLabel}>{live.this_over.length ? 'This over' : 'Last 6'}</Text>
            <View style={styles.chips}>
              {(live.this_over.length ? live.this_over : live.last_six).map((b, i) => <BallChip key={i} label={b} size={28} dark />)}
              {!live.this_over.length && !live.last_six.length && <Text style={styles.ballsLabel}>No balls yet</Text>}
            </View>
          </View>
        </>
      )}
    </View>
  );
}

function Rate({ label, value }: { label: string; value?: string }) {
  return (
    <View style={styles.rate}>
      <Text style={styles.rateLabel}>{label}</Text>
      <Text style={styles.rateValue}>{value ?? '-'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.navy900, paddingHorizontal: 16, paddingBottom: 16, gap: 14 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  meta: { color: colors.grey300, fontFamily: fonts.medium, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5, flex: 1 },
  teams: { flexDirection: 'row', alignItems: 'flex-start' },
  side: { flex: 1, gap: 6 },
  vs: { color: colors.grey500, fontFamily: fonts.display, fontSize: 16, marginTop: 14, marginHorizontal: 8 },
  teamName: { color: colors.white, fontFamily: fonts.semibold, fontSize: 14 },
  sideScore: { color: colors.white, fontFamily: fonts.display, fontSize: 32, lineHeight: 36 },
  sideOvers: { color: colors.grey300, fontFamily: fonts.text, fontSize: 13 },
  yetToBat: { color: colors.grey500, fontFamily: fonts.text, fontSize: 13 },
  statusBox: { backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: radius.md, paddingVertical: 8, paddingHorizontal: 12 },
  status: { color: colors.gold, fontFamily: fonts.semibold, fontSize: 13, textAlign: 'center' },
  rates: { flexDirection: 'row', gap: 8 },
  rate: { flex: 1, backgroundColor: colors.navy800, borderRadius: radius.md, paddingVertical: 8, alignItems: 'center' },
  rateLabel: { color: colors.grey500, fontFamily: fonts.medium, fontSize: 11, textTransform: 'uppercase' },
  rateValue: { color: colors.white, fontFamily: fonts.display, fontSize: 18 },
  table: { backgroundColor: colors.navy800, borderRadius: radius.md, padding: 12, gap: 6 },
  tRow: { flexDirection: 'row', alignItems: 'center' },
  tHead: { color: colors.grey500, fontFamily: fonts.semibold, fontSize: 11, textTransform: 'uppercase' },
  tName: { color: colors.white, fontFamily: fonts.medium, fontSize: 14 },
  tCell: { width: 34, textAlign: 'right', color: colors.grey300, fontFamily: fonts.medium, fontSize: 13 },
  tStrong: { color: colors.white, fontFamily: fonts.bold },
  waiting: { color: colors.grey500, fontFamily: fonts.text, fontSize: 13, fontStyle: 'italic' },
  ballsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ballsLabel: { color: colors.grey300, fontFamily: fonts.medium, fontSize: 12 },
  chips: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1, justifyContent: 'flex-end' },
});
