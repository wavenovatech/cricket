// Match card used in lists: teams, scores, status, date/venue or result.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDateTime, inningsFor, isLive, MATCH_STATUS, STAGE } from '@/lib/format';
import { colors, fonts, radius, shadow } from '@/lib/theme';
import type { MatchCard as Match, TeamRef } from '@/lib/types';
import { TeamLogo } from './TeamLogo';
import { Badge, LiveBadge } from './ui';

function TeamLine({ team, match, dim, big }: { team: TeamRef | null; match: Match; dim: boolean; big?: boolean }) {
  const inn = team ? inningsFor(match, team.id) : null;
  const batting = isLive(match.status) && inn && match.innings[match.innings.length - 1] === inn;
  return (
    <View style={styles.teamLine}>
      <TeamLogo team={team} size={big ? 40 : 32} />
      <Text style={[styles.teamName, big && { fontSize: 16 }, dim && styles.dim]} numberOfLines={1}>
        {team?.name || 'To be decided'}
      </Text>
      {batting && <Ionicons name="caret-back" size={12} color={colors.live} />}
      {inn ? (
        <Text style={[styles.score, big && { fontSize: 24 }, dim && styles.dim]}>
          {inn.runs}/{inn.wickets}
          <Text style={styles.overs}> ({inn.overs})</Text>
        </Text>
      ) : null}
    </View>
  );
}

function MatchCardBase({ match, big, onPress }: { match: Match; big?: boolean; onPress?: () => void }) {
  const live = isLive(match.status);
  const done = match.status === 'completed';
  const stage = match.stage === 'group' && match.group_name ? match.group_name : STAGE[match.stage] || match.stage;
  return (
    <Pressable
      onPress={onPress || (() => router.push(`/match/${match.id}`))}
      style={({ pressed }) => [styles.card, live && styles.liveCard, pressed && { opacity: 0.88 }]}>
      <View style={styles.head}>
        <Text style={styles.meta} numberOfLines={1}>
          {match.match_no ? `Match ${match.match_no} · ` : ''}{stage}
        </Text>
        {live ? (
          <LiveBadge label={match.status === 'innings_break' ? 'BREAK' : 'LIVE'} />
        ) : done ? (
          <Badge text="RESULT" tone="green" />
        ) : match.status === 'scheduled' ? (
          <Badge text="UPCOMING" tone="navy" />
        ) : (
          <Badge text={(MATCH_STATUS[match.status] || match.status).toUpperCase()} tone="grey" />
        )}
      </View>
      <View style={{ gap: 8 }}>
        <TeamLine team={match.team_a} match={match} big={big} dim={done && !!match.winner_id && match.winner_id !== match.team_a?.id} />
        <TeamLine team={match.team_b} match={match} big={big} dim={done && !!match.winner_id && match.winner_id !== match.team_b?.id} />
      </View>
      <View style={styles.foot}>
        {match.result_text ? (
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={[styles.result, live && { color: colors.live }]} numberOfLines={2}>{match.result_text}</Text>
            {!!match.player_of_match && (
              <Text style={styles.potm} numberOfLines={1}>🏅 Player of the Match: {match.player_of_match.full_name}</Text>
            )}
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
            <Ionicons name="calendar-outline" size={14} color={colors.muted} />
            <Text style={styles.when} numberOfLines={1}>
              {formatDateTime(match.scheduled_at)}{match.venue ? ` · ${match.venue}` : ''}
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

export const MatchCard = memo(MatchCardBase);

const styles = StyleSheet.create({
  potm: { fontFamily: fonts.medium, fontSize: 12, color: colors.grey700 },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, gap: 12, ...shadow },
  liveCard: { borderWidth: 1, borderColor: 'rgba(239,59,59,0.35)' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  meta: { fontFamily: fonts.semibold, fontSize: 12, color: colors.muted, flex: 1, textTransform: 'uppercase', letterSpacing: 0.4 },
  teamLine: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  teamName: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  score: { fontFamily: fonts.display, fontSize: 20, color: colors.navy900 },
  overs: { fontFamily: fonts.text, fontSize: 12, color: colors.muted },
  dim: { color: colors.grey500 },
  foot: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: 10, flexDirection: 'row' },
  result: { fontFamily: fonts.semibold, fontSize: 13, color: colors.green700, flex: 1 },
  when: { fontFamily: fonts.text, fontSize: 12, color: colors.muted, flex: 1 },
});
