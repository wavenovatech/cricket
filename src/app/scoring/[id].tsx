// Scoring console: toss & openers, ball-by-ball pad, wickets, crease changes, undo, innings and result.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { BallChip } from '@/components/BallChip';
import { ErrorState, SkeletonList } from '@/components/States';
import { TeamLogo } from '@/components/TeamLogo';
import { Button, Card, Chips } from '@/components/ui';
import { api, realtime } from '@/lib/client';
import { DISMISSAL, MATCH_STATUS } from '@/lib/format';
import { useApi } from '@/lib/hooks';
import { colors, fonts, radius } from '@/lib/theme';
import { useToast } from '@/lib/toast';
import type { Snapshot, SquadPlayer, TeamRef } from '@/lib/types';

type Extra = 'none' | 'wd' | 'nb' | 'b' | 'lb';
const EXTRAS: { value: Extra; label: string }[] = [
  { value: 'none', label: 'Legal' },
  { value: 'wd', label: 'Wide' },
  { value: 'nb', label: 'No-ball' },
  { value: 'b', label: 'Bye' },
  { value: 'lb', label: 'Leg-bye' },
];
const NEEDS_FIELDER = ['caught', 'run_out', 'stumped'];

function PlayerPick({ title, players, value, onChange, disabled = [] }: {
  title: string; players: SquadPlayer[]; value: number | null; onChange: (id: number) => void; disabled?: number[];
}) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.label}>{title}</Text>
      <View style={styles.pickWrap}>
        {players.map((p) => {
          const off = disabled.includes(p.id);
          const on = value === p.id;
          return (
            <Pressable key={p.id} disabled={off} onPress={() => onChange(p.id)} style={[styles.pick, on && styles.pickOn, off && { opacity: 0.35 }]}>
              <Text style={[styles.pickText, on && { color: colors.white }]} numberOfLines={1}>
                {p.full_name}{p.jersey_number != null ? ` #${p.jersey_number}` : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function ScoringConsole() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const matchId = Number(id);
  const toast = useToast();
  const snap = useApi<Snapshot>(`/scoring/matches/${matchId}`);
  const [busy, setBusy] = useState(false);
  const { setData } = snap;

  // Stay in sync with other devices scoring the same match.
  useEffect(() => {
    const rt = realtime();
    const leave = rt.joinMatch(matchId);
    const off = rt.on('match:update', (s: Snapshot) => {
      if (s?.match?.id === matchId) setData(s);
    });
    return () => {
      leave();
      off();
    };
  }, [matchId, setData]);

  /** Run a scoring command; every command returns the new snapshot. */
  const run = async (path: string, body?: unknown, ok?: string) => {
    setBusy(true);
    try {
      const next = await api.post<Snapshot>(`/scoring/matches/${matchId}/${path}`, body ?? {});
      setData(next);
      if (ok) toast({ title: ok, tone: 'success' });
      return true;
    } catch (e: any) {
      if (e.status === 409) {
        toast({ title: 'Score changed on another device', body: 'Refreshed to the latest score.', tone: 'error' });
        snap.refetch();
      } else {
        const fieldMsg = e.fields ? Object.values(e.fields)[0] : null;
        Alert.alert('Not saved', (fieldMsg as string) || e.message);
      }
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (snap.loading && !snap.data) return <SkeletonList count={3} />;
  if (snap.error && !snap.data) return <ErrorState message={snap.error} onRetry={snap.reload} />;
  const s = snap.data;
  if (!s) return null;
  const m = s.match;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen
        options={{
          title: `${m.team_a?.short_name || 'A'} v ${m.team_b?.short_name || 'B'}`,
          headerRight: () => (
            <Pressable onPress={() => router.push(`/match/${m.id}`)} hitSlop={8} accessibilityLabel="Open match centre">
              <Ionicons name="tv-outline" size={22} color={colors.white} />
            </Pressable>
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <Summary s={s} />
        {m.status === 'scheduled' && <StartForm s={s} busy={busy} run={run} />}
        {m.status === 'innings_break' && <SecondInnings s={s} busy={busy} run={run} />}
        {m.status === 'live' && s.live && <LiveConsole s={s} busy={busy} run={run} />}
        {(m.status === 'live' || m.status === 'innings_break') && <MatchActions s={s} busy={busy} run={run} />}
        {m.status === 'completed' && <Completed s={s} busy={busy} run={run} />}
        {['abandoned', 'cancelled'].includes(m.status) && (
          <Card><Text style={styles.muted}>This match is {MATCH_STATUS[m.status]?.toLowerCase()}. Nothing to score.</Text></Card>
        )}
      </ScrollView>
      {busy && (
        <View style={styles.busy} pointerEvents="none">
          <ActivityIndicator color={colors.white} />
        </View>
      )}
    </View>
  );
}

type Run = (path: string, body?: unknown, ok?: string) => Promise<boolean>;

const teamOf = (s: Snapshot, tid?: number | null): TeamRef | null =>
  !tid ? null : s.match.team_a?.id === tid ? s.match.team_a : s.match.team_b?.id === tid ? s.match.team_b : null;
const squadOf = (s: Snapshot, tid?: number | null) => (tid ? s.squads[String(tid)] || [] : []);

function Summary({ s }: { s: Snapshot }) {
  const live = s.live;
  return (
    <View style={styles.summary}>
      {s.innings.length === 0 ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <TeamLogo team={s.match.team_a} size={36} />
          <Text style={styles.sumVs}>vs</Text>
          <TeamLogo team={s.match.team_b} size={36} />
          <Text style={[styles.sumMeta, { flex: 1 }]}>{s.match.overs} overs · {MATCH_STATUS[s.match.status]}</Text>
        </View>
      ) : (
        s.innings.map((inn) => (
          <View key={inn.number} style={styles.sumRow}>
            <TeamLogo team={teamOf(s, inn.batting_team_id)} size={28} />
            <Text style={styles.sumTeam} numberOfLines={1}>{teamOf(s, inn.batting_team_id)?.name}</Text>
            <Text style={styles.sumScore}>{inn.runs}/{inn.wickets}</Text>
            <Text style={styles.sumMeta}>({inn.overs})</Text>
          </View>
        ))
      )}
      {live && (
        <>
          <Text style={styles.sumMeta}>
            CRR {live.crr}{live.target ? ` · Target ${live.target} · Need ${live.runs_needed} off ${live.balls_left}` : ''}
          </Text>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <Text style={styles.sumMeta}>This over</Text>
            {live.this_over.map((b, i) => <BallChip key={i} label={b} size={26} dark />)}
            {!live.this_over.length && <Text style={styles.sumMeta}>-</Text>}
          </View>
        </>
      )}
      {!!s.match.result_text && <Text style={styles.result}>{s.match.result_text}</Text>}
    </View>
  );
}

function StartForm({ s, busy, run }: { s: Snapshot; busy: boolean; run: Run }) {
  const a = s.match.team_a;
  const b = s.match.team_b;
  const [toss, setToss] = useState<number | null>(null);
  const [decision, setDecision] = useState<'bat' | 'bowl' | null>(null);
  const [striker, setStriker] = useState<number | null>(null);
  const [non, setNon] = useState<number | null>(null);
  const [bowler, setBowler] = useState<number | null>(null);
  if (!a || !b) return <Card><Text style={styles.muted}>Both teams must be set before the match can start.</Text></Card>;
  const battingId = toss && decision ? (decision === 'bat' ? toss : toss === a.id ? b.id : a.id) : null;
  const bowlingId = battingId ? (battingId === a.id ? b.id : a.id) : null;
  const ready = toss && decision && striker && non && bowler && striker !== non;

  return (
    <Card style={{ gap: 16 }}>
      <Text style={styles.h}>Start match</Text>
      <View style={{ gap: 8 }}>
        <Text style={styles.label}>Toss won by</Text>
        <Chips options={[{ value: a.id, label: a.name }, { value: b.id, label: b.name }]} value={toss} onChange={(v) => { setToss(v); setStriker(null); setNon(null); setBowler(null); }} />
      </View>
      <View style={{ gap: 8 }}>
        <Text style={styles.label}>Elected to</Text>
        <Chips options={[{ value: 'bat', label: 'Bat' }, { value: 'bowl', label: 'Bowl' }]} value={decision} onChange={(v) => { setDecision(v as 'bat' | 'bowl'); setStriker(null); setNon(null); setBowler(null); }} />
      </View>
      {battingId && bowlingId && (
        <>
          <Text style={styles.sub}>{teamOf(s, battingId)?.name} bat first</Text>
          <PlayerPick title="Striker" players={squadOf(s, battingId)} value={striker} onChange={setStriker} disabled={non ? [non] : []} />
          <PlayerPick title="Non-striker" players={squadOf(s, battingId)} value={non} onChange={setNon} disabled={striker ? [striker] : []} />
          <PlayerPick title="Opening bowler" players={squadOf(s, bowlingId)} value={bowler} onChange={setBowler} />
        </>
      )}
      <Button
        title="Start match"
        icon="play"
        disabled={!ready}
        loading={busy}
        onPress={() => run('start', { toss_winner_id: toss, toss_decision: decision, striker_id: striker, non_striker_id: non, bowler_id: bowler }, 'Match started')}
      />
    </Card>
  );
}

function SecondInnings({ s, busy, run }: { s: Snapshot; busy: boolean; run: Run }) {
  const first = s.innings[0];
  const battingId = first?.bowling_team_id;
  const bowlingId = first?.batting_team_id;
  const [striker, setStriker] = useState<number | null>(null);
  const [non, setNon] = useState<number | null>(null);
  const [bowler, setBowler] = useState<number | null>(null);
  if (!first) return null;
  return (
    <Card style={{ gap: 16 }}>
      <Text style={styles.h}>Innings break</Text>
      <Text style={styles.sub}>
        {teamOf(s, battingId)?.name} need {first.runs + 1} to win from {s.match.overs} overs.
      </Text>
      <PlayerPick title="Striker" players={squadOf(s, battingId)} value={striker} onChange={setStriker} disabled={non ? [non] : []} />
      <PlayerPick title="Non-striker" players={squadOf(s, battingId)} value={non} onChange={setNon} disabled={striker ? [striker] : []} />
      <PlayerPick title="Opening bowler" players={squadOf(s, bowlingId)} value={bowler} onChange={setBowler} />
      <Button
        title="Start second innings"
        icon="play"
        disabled={!striker || !non || !bowler}
        loading={busy}
        onPress={() => run('second-innings', { striker_id: striker, non_striker_id: non, bowler_id: bowler }, 'Second innings started')}
      />
    </Card>
  );
}

function LiveConsole({ s, busy, run }: { s: Snapshot; busy: boolean; run: Run }) {
  const live = s.live!;
  const inn = s.innings.find((i) => i.number === live.innings_number)!;
  const batting = squadOf(s, live.batting_team_id);
  const bowling = squadOf(s, live.bowling_team_id);
  const out = useMemo(() => inn.batting.filter((b) => b.is_out).map((b) => b.player_id), [inn.batting]);
  const lastOverBowler = (inn.overs_timeline[inn.overs_timeline.length - 1] as any)?.bowler_id as number | undefined;

  const [extra, setExtra] = useState<Extra>('none');
  const [wicket, setWicket] = useState(false);
  const [dismissal, setDismissal] = useState('bowled');
  const [dismissed, setDismissed] = useState<number | null>(null);
  const [fielder, setFielder] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [newStriker, setNewStriker] = useState<number | null>(null);
  const [newNon, setNewNon] = useState<number | null>(null);
  const [newBowler, setNewBowler] = useState<number | null>(null);

  const strikerId = live.striker?.player_id ?? null;
  const nonId = live.non_striker?.player_id ?? null;
  useEffect(() => {
    setDismissed(strikerId);
  }, [strikerId, wicket]);
  // Only some dismissals are possible off a wide / no-ball.
  useEffect(() => {
    if (extra === 'nb' && !['run_out', 'obstructing'].includes(dismissal)) setDismissal('run_out');
    if (extra === 'wd' && !['run_out', 'stumped', 'hit_wicket', 'obstructing'].includes(dismissal)) setDismissal('stumped');
  }, [extra, dismissal]);

  // Batters or the bowler are missing: choose them before the next ball.
  if (live.needs.striker || live.needs.non_striker || live.needs.bowler) {
    const atCrease = [strikerId, nonId].filter(Boolean) as number[];
    return (
      <Card style={{ gap: 16 }}>
        <Text style={styles.h}>{live.needs.bowler && !live.needs.striker && !live.needs.non_striker ? 'New over' : 'Next at the crease'}</Text>
        {live.needs.striker && (
          <PlayerPick title="New striker" players={batting} value={newStriker} onChange={setNewStriker} disabled={[...out, ...atCrease, ...(newNon ? [newNon] : [])]} />
        )}
        {live.needs.non_striker && (
          <PlayerPick title="New non-striker" players={batting} value={newNon} onChange={setNewNon} disabled={[...out, ...atCrease, ...(newStriker ? [newStriker] : [])]} />
        )}
        {live.needs.bowler && (
          <PlayerPick title="Bowler for this over" players={bowling} value={newBowler} onChange={setNewBowler} disabled={lastOverBowler ? [lastOverBowler] : []} />
        )}
        <Button
          title="Confirm"
          disabled={(live.needs.striker && !newStriker) || (live.needs.non_striker && !newNon) || (live.needs.bowler && !newBowler)}
          loading={busy}
          onPress={async () => {
            const ok = await run('crease', {
              ...(live.needs.striker ? { striker_id: newStriker } : {}),
              ...(live.needs.non_striker ? { non_striker_id: newNon } : {}),
              ...(live.needs.bowler ? { bowler_id: newBowler } : {}),
            });
            if (ok) {
              setNewStriker(null);
              setNewNon(null);
              setNewBowler(null);
            }
          }}
        />
        <Button title="Undo last ball" icon="arrow-undo" variant="secondary" disabled={busy || !inn.ball_count} onPress={() => run('undo', {}, 'Last ball removed')} />
      </Card>
    );
  }

  const send = async (runs: number) => {
    const body: Record<string, unknown> = { runs_bat: 0, extras_runs: 0, is_wicket: false, expected_seq: inn.ball_count };
    if (extra === 'none') body.runs_bat = runs;
    if (extra === 'wd') Object.assign(body, { extras_type: 'wd', extras_runs: 1 + runs });
    if (extra === 'nb') Object.assign(body, { extras_type: 'nb', extras_runs: 1, runs_bat: runs });
    if (extra === 'b' || extra === 'lb') Object.assign(body, { extras_type: extra, extras_runs: Math.max(1, runs) });
    if (wicket) {
      Object.assign(body, {
        is_wicket: true,
        dismissal_type: dismissal,
        dismissed_player_id: dismissed ?? strikerId,
        fielder_id: NEEDS_FIELDER.includes(dismissal) ? fielder : null,
      });
    }
    if (note.trim()) body.commentary = note.trim();
    const ok = await run('ball', body);
    if (ok) {
      setExtra('none');
      setWicket(false);
      setFielder(null);
      setDismissal('bowled');
      setNote('');
    }
  };

  const runsOptions = extra === 'b' || extra === 'lb' ? [1, 2, 3, 4] : [0, 1, 2, 3, 4, 6];
  const runLabel = (r: number) => (extra === 'wd' ? (r === 0 ? 'wd' : `wd+${r}`) : extra === 'nb' ? (r === 0 ? 'nb' : `nb+${r}`) : extra === 'none' ? String(r) : `${r}${extra}`);
  const fielderMissing = wicket && NEEDS_FIELDER.includes(dismissal) && dismissal !== 'run_out' && !fielder;

  return (
    <View style={{ gap: 14 }}>
      <Card style={{ gap: 6 }}>
        <View style={styles.crease}>
          <Ionicons name="baseball" size={14} color={colors.green600} />
          <Text style={styles.creaseName} numberOfLines={1}>{live.striker?.name}*</Text>
          <Text style={styles.creaseFig}>{live.striker?.runs} ({live.striker?.balls})</Text>
        </View>
        <View style={styles.crease}>
          <View style={{ width: 14 }} />
          <Text style={[styles.creaseName, { color: colors.grey700 }]} numberOfLines={1}>{live.non_striker?.name}</Text>
          <Text style={styles.creaseFig}>{live.non_striker?.runs} ({live.non_striker?.balls})</Text>
        </View>
        <View style={[styles.crease, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: 6 }]}>
          <Ionicons name="sync" size={14} color={colors.navy700} />
          <Text style={styles.creaseName} numberOfLines={1}>{live.bowler?.name}</Text>
          <Text style={styles.creaseFig}>{live.bowler?.overs}-{live.bowler?.maidens}-{live.bowler?.runs}-{live.bowler?.wickets}</Text>
        </View>
      </Card>

      <Card style={{ gap: 14 }}>
        <View style={styles.extrasRow}>
          {EXTRAS.map((e) => (
            <Pressable key={e.value} onPress={() => setExtra(e.value)} style={[styles.extraBtn, extra === e.value && styles.extraOn]}>
              <Text style={[styles.extraText, extra === e.value && { color: colors.white }]}>{e.label}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.hint}>
          {extra === 'wd' ? 'Wide: 1 penalty + runs taken.' : extra === 'nb' ? 'No-ball: 1 penalty + runs off the bat.' : extra === 'b' || extra === 'lb' ? 'Runs taken as byes / leg byes.' : 'Runs off the bat.'}
          {wicket ? '  Wicket will be recorded with this ball.' : ''}
        </Text>
        <View style={styles.pad}>
          {runsOptions.map((r) => (
            <Pressable
              key={r}
              disabled={busy || fielderMissing}
              onPress={() => send(r)}
              style={({ pressed }) => [styles.runBtn, r === 4 && { backgroundColor: colors.four }, r === 6 && { backgroundColor: colors.six }, wicket && { backgroundColor: colors.wicket }, pressed && { opacity: 0.7 }, (busy || fielderMissing) && { opacity: 0.4 }]}>
              <Text style={styles.runText}>{wicket ? `W ${runLabel(r)}` : runLabel(r)}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => setWicket((w) => !w)} style={[styles.wicketBtn, wicket && { backgroundColor: colors.wicket }]}>
          <Ionicons name="close-circle" size={20} color={wicket ? colors.white : colors.wicket} />
          <Text style={[styles.wicketText, wicket && { color: colors.white }]}>{wicket ? 'Wicket on: choose details, then tap the runs' : 'Wicket'}</Text>
        </Pressable>
        {wicket && (
          <View style={{ gap: 12 }}>
            <View style={{ gap: 8 }}>
              <Text style={styles.label}>How out</Text>
              <Chips
                options={Object.entries(DISMISSAL)
                  .filter(([k]) => (extra === 'nb' ? ['run_out', 'obstructing'].includes(k) : extra === 'wd' ? ['run_out', 'stumped', 'hit_wicket', 'obstructing'].includes(k) : true))
                  .map(([value, label]) => ({ value, label }))}
                value={dismissal}
                onChange={setDismissal}
              />
            </View>
            <PlayerPick
              title="Batter out"
              players={batting.filter((p) => p.id === strikerId || p.id === nonId)}
              value={dismissed}
              onChange={setDismissed}
            />
            {NEEDS_FIELDER.includes(dismissal) && (
              <PlayerPick title={dismissal === 'caught' ? 'Caught by' : dismissal === 'stumped' ? 'Stumped by' : 'Run out by (optional)'} players={bowling} value={fielder} onChange={setFielder} />
            )}
          </View>
        )}
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Commentary note (optional)"
          placeholderTextColor={colors.grey500}
          style={styles.note}
          maxLength={500}
        />
      </Card>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title="Undo" icon="arrow-undo" variant="secondary" style={{ flex: 1 }} disabled={busy || !inn.ball_count} onPress={() => run('undo', {}, 'Last ball removed')} />
        <Button title="Swap strike" icon="swap-horizontal" variant="secondary" style={{ flex: 1 }} disabled={busy} onPress={() => run('crease', { swap: true })} />
      </View>
    </View>
  );
}

function MatchActions({ s, busy, run }: { s: Snapshot; busy: boolean; run: Run }) {
  const [completing, setCompleting] = useState(false);
  const [potm, setPotm] = useState<number | null>(null);
  const all = [...squadOf(s, s.match.team_a?.id), ...squadOf(s, s.match.team_b?.id)];
  const inningsOpen = s.match.status === 'live' && s.innings.some((i) => !i.is_closed);
  return (
    <Card style={{ gap: 12 }}>
      <Text style={styles.h}>Match controls</Text>
      {inningsOpen && (
        <Button
          title="End innings now"
          icon="stop-circle-outline"
          variant="navy"
          disabled={busy}
          onPress={() => Alert.alert('End this innings?', 'Use this when the batting side is all out early or play is stopped.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'End innings', style: 'destructive', onPress: () => run('end-innings', {}, 'Innings closed') },
          ])}
        />
      )}
      {s.match.status === 'innings_break' && (
        <Button title="Undo last ball of innings 1" icon="arrow-undo" variant="secondary" disabled={busy} onPress={() => run('undo', {}, 'Innings re-opened')} />
      )}
      {!completing ? (
        <Button title="Complete match" icon="flag-outline" variant="secondary" disabled={busy} onPress={() => setCompleting(true)} />
      ) : (
        <View style={{ gap: 12 }}>
          <Text style={styles.sub}>The result is worked out from the scores. Pick the player of the match (optional).</Text>
          <PlayerPick title="Player of the match" players={all} value={potm} onChange={setPotm} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title="Cancel" variant="secondary" style={{ flex: 1 }} onPress={() => setCompleting(false)} />
            <Button
              title="Complete"
              variant="danger"
              style={{ flex: 1 }}
              loading={busy}
              onPress={() => run('complete', potm ? { player_of_match_id: potm } : {}, 'Match completed').then((ok) => ok && setCompleting(false))}
            />
          </View>
        </View>
      )}
    </Card>
  );
}

function Completed({ s, busy, run }: { s: Snapshot; busy: boolean; run: Run }) {
  const all = [...squadOf(s, s.match.team_a?.id), ...squadOf(s, s.match.team_b?.id)];
  const [potm, setPotm] = useState<number | null>(s.match.player_of_match?.id ?? null);
  return (
    <Card style={{ gap: 14 }}>
      <Text style={styles.h}>Match completed</Text>
      <Text style={styles.sub}>{s.match.result_text}</Text>
      <PlayerPick title="Player of the match" players={all} value={potm} onChange={setPotm} />
      <Button
        title="Save player of the match"
        icon="star"
        disabled={!potm || potm === s.match.player_of_match?.id}
        loading={busy}
        onPress={() => run('player-of-match', { player_id: potm }, 'Player of the match saved')}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  muted: { fontFamily: fonts.text, color: colors.muted },
  h: { fontFamily: fonts.display, fontSize: 20, color: colors.navy900, textTransform: 'uppercase' },
  sub: { fontFamily: fonts.medium, fontSize: 14, color: colors.grey700 },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: colors.grey700 },
  hint: { fontFamily: fonts.text, fontSize: 12, color: colors.muted },
  pickWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pick: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, maxWidth: '100%' },
  pickOn: { backgroundColor: colors.navy900, borderColor: colors.navy900 },
  pickText: { fontFamily: fonts.medium, fontSize: 13, color: colors.text },
  summary: { backgroundColor: colors.navy900, borderRadius: radius.lg, padding: 14, gap: 8 },
  sumRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sumTeam: { flex: 1, color: colors.white, fontFamily: fonts.semibold, fontSize: 14 },
  sumScore: { color: colors.white, fontFamily: fonts.display, fontSize: 26 },
  sumMeta: { color: colors.grey300, fontFamily: fonts.text, fontSize: 12 },
  sumVs: { color: colors.grey500, fontFamily: fonts.display, fontSize: 16 },
  result: { color: colors.green500, fontFamily: fonts.semibold, fontSize: 13 },
  crease: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  creaseName: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  creaseFig: { fontFamily: fonts.bold, fontSize: 14, color: colors.navy900 },
  extrasRow: { flexDirection: 'row', gap: 6 },
  extraBtn: { flex: 1, paddingVertical: 9, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.amber500, alignItems: 'center', backgroundColor: colors.amber50 },
  extraOn: { backgroundColor: colors.amber500 },
  extraText: { fontFamily: fonts.semibold, fontSize: 12, color: '#b54708' },
  pad: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  runBtn: { width: '30%', flexGrow: 1, height: 62, borderRadius: radius.md, backgroundColor: colors.navy800, alignItems: 'center', justifyContent: 'center' },
  runText: { color: colors.white, fontFamily: fonts.display, fontSize: 26 },
  wicketBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 2, borderColor: colors.wicket, borderRadius: radius.md, paddingVertical: 12 },
  wicketText: { fontFamily: fonts.bold, fontSize: 15, color: colors.wicket },
  note: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, fontFamily: fonts.text, fontSize: 14, color: colors.text },
  busy: { position: 'absolute', top: 12, right: 12, backgroundColor: 'rgba(11,23,54,0.8)', borderRadius: 999, padding: 8 },
});
