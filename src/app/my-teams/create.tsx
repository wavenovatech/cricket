// Create your own team: details, logo, squad (up to squad_limit), captain / vice-captain, submit for approval.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { ImagePickerField } from '@/components/ImagePickerField';
import { emptyPlayer, PlayerForm, playerToApi, validatePlayer, type PlayerInput } from '@/components/PlayerForm';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState, ErrorState, SkeletonList } from '@/components/States';
import { Badge, Button, Card, Field } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/client';
import { PLAYER_ROLE } from '@/lib/format';
import { useTournamentPath } from '@/lib/tournament';
import { useApi } from '@/lib/hooks';
import { colors, fonts, radius } from '@/lib/theme';

export default function CreateTeamScreen() {
  const { user, refreshMe } = useAuth();
  const tournament = useApi<any>(useTournamentPath());
  const [team, setTeam] = useState({ name: '', short_name: '', logo_url: null as string | null, description: '' });
  const [players, setPlayers] = useState<PlayerInput[]>([]);
  const [captain, setCaptain] = useState<number | null>(null);
  const [vice, setVice] = useState<number | null>(null);
  const [editing, setEditing] = useState<{ index: number; value: PlayerInput; errors: Record<string, string> } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  if (!user) return <EmptyState icon="shield-outline" title="Log in to create a team" action="Log in" onAction={() => router.replace('/auth/login')} />;
  if (tournament.loading && !tournament.data) return <SkeletonList count={2} />;
  if (tournament.error && !tournament.data) return <ErrorState message={tournament.error} onRetry={tournament.reload} />;
  const t = tournament.data;
  if (!t) return <EmptyState icon="trophy-outline" title="No tournament is open" />;
  if (!t.registration_open) {
    return <EmptyState icon="lock-closed-outline" title="Registration is closed" message={`Team registration for ${t.name} is not open right now.`} />;
  }
  const limit: number = t.squad_limit || 15;

  const savePlayer = () => {
    if (!editing) return;
    const e = validatePlayer(editing.value);
    const mobile = editing.value.mobile.replace(/\D/g, '').slice(-10);
    if (mobile && players.some((p, i) => i !== editing.index && p.mobile.replace(/\D/g, '').slice(-10) === mobile)) {
      e.mobile = 'Another player in this squad has this number';
    }
    if (Object.keys(e).length) return setEditing({ ...editing, errors: e });
    setPlayers((list) => {
      const next = [...list];
      if (editing.index >= next.length) next.push(editing.value);
      else next[editing.index] = editing.value;
      return next;
    });
    setEditing(null);
  };

  const removePlayer = (i: number) => {
    setPlayers((list) => list.filter((_, j) => j !== i));
    const shift = (v: number | null) => (v === null ? null : v === i ? null : v > i ? v - 1 : v);
    setCaptain(shift);
    setVice(shift);
  };

  const submit = async () => {
    const e: Record<string, string> = {};
    if (team.name.trim().length < 2) e.name = 'Enter the team name';
    if (team.short_name.trim().length > 6) e.short_name = 'At most 6 letters';
    setErrors(e);
    if (Object.keys(e).length) return;
    if (editing) return Alert.alert('Finish the player', 'Save or cancel the player you are editing first.');
    setBusy(true);
    try {
      const created = await api.post('/me/teams', {
        tournament_id: t.id,
        name: team.name.trim(),
        short_name: team.short_name.trim().toUpperCase() || null,
        logo_url: team.logo_url,
        description: team.description.trim() || null,
        players: players.map(playerToApi),
        captain_index: captain,
        vice_captain_index: vice,
      });
      refreshMe().catch(() => {});
      Alert.alert('Team submitted', `${created.name} is waiting for approval by the organisers. We'll notify you.`);
      router.replace(`/my-teams/${created.id}`);
    } catch (err: any) {
      const f = err.fields || {};
      setErrors({ ...f, _: err.message });
      // Map squad errors like "players.2.mobile" back to the player.
      const key = Object.keys(f).find((k) => k.startsWith('players.'));
      if (key) {
        const idx = Number(key.split('.')[1]);
        if (players[idx]) setEditing({ index: idx, value: players[idx], errors: { [key.split('.')[2]]: f[key] } });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <View style={styles.banner}>
          <Ionicons name="trophy" size={18} color={colors.gold} />
          <Text style={styles.bannerText} numberOfLines={2}>Registering for {t.name}</Text>
        </View>

        <View>
          <SectionHeader title="Team details" />
          <Card style={{ gap: 14 }}>
            <ImagePickerField value={team.logo_url} onChange={(u) => setTeam((s) => ({ ...s, logo_url: u }))} folder="teams" name={team.name} label="Team logo" />
            <Field label="Team name *" value={team.name} onChangeText={(v) => setTeam((s) => ({ ...s, name: v }))} placeholder="e.g. Mahavir Warriors" error={errors.name} />
            <Field label="Short name" value={team.short_name} onChangeText={(v) => setTeam((s) => ({ ...s, short_name: v.toUpperCase() }))} placeholder="e.g. MW" maxLength={6} autoCapitalize="characters" error={errors.short_name} />
            <Field label="About the team" value={team.description} onChangeText={(v) => setTeam((s) => ({ ...s, description: v }))} multiline maxLength={1000} error={errors.description} />
          </Card>
        </View>

        <View>
          <SectionHeader title={`Squad (${players.length}/${limit})`} />
          <Text style={styles.help}>Tap C / VC to choose the captain and vice-captain. You can add more players later.</Text>
          <View style={{ gap: 10, marginTop: 10 }}>
            {players.map((p, i) =>
              editing?.index === i ? null : (
                <Card key={i} style={styles.player}>
                  <Avatar name={p.full_name} url={p.photo_url} size={40} />
                  <Pressable style={{ flex: 1 }} onPress={() => setEditing({ index: i, value: p, errors: {} })}>
                    <Text style={styles.pName} numberOfLines={1}>{p.full_name}</Text>
                    <Text style={styles.pMeta}>{PLAYER_ROLE[p.role]}{p.jersey_number ? ` · #${p.jersey_number}` : ''}{p.tshirt_size ? ` · ${p.tshirt_size}` : ''}{p.mobile ? ` · ${p.mobile}` : ''}</Text>
                  </Pressable>
                  <Pressable onPress={() => { setCaptain(captain === i ? null : i); if (vice === i) setVice(null); }} hitSlop={4}>
                    <Badge text="C" tone={captain === i ? 'gold' : 'grey'} />
                  </Pressable>
                  <Pressable onPress={() => { setVice(vice === i ? null : i); if (captain === i) setCaptain(null); }} hitSlop={4}>
                    <Badge text="VC" tone={vice === i ? 'navy' : 'grey'} />
                  </Pressable>
                  <Pressable onPress={() => removePlayer(i)} hitSlop={6} accessibilityLabel="Remove player">
                    <Ionicons name="trash-outline" size={20} color={colors.red600} />
                  </Pressable>
                </Card>
              ))}
            {editing && (
              <Card style={{ gap: 14, borderWidth: 1, borderColor: colors.green600 }}>
                <Text style={styles.editTitle}>{editing.index >= players.length ? 'New player' : 'Edit player'}</Text>
                <PlayerForm value={editing.value} errors={editing.errors} onChange={(v) => setEditing({ ...editing, value: v })} />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Button title="Cancel" variant="secondary" onPress={() => setEditing(null)} style={{ flex: 1 }} />
                  <Button title="Save player" onPress={savePlayer} style={{ flex: 1 }} />
                </View>
              </Card>
            )}
            {!editing && players.length < limit && (
              <Button title="Add player" icon="person-add-outline" variant="secondary" onPress={() => setEditing({ index: players.length, value: emptyPlayer(), errors: {} })} />
            )}
          </View>
        </View>

        {!!errors._ && <Text style={styles.error}>{errors._}</Text>}
        <Button title="Submit for approval" icon="send" onPress={submit} loading={busy} />
        <Text style={styles.help}>Your team will show as Pending until an organiser approves it.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.navy900, borderRadius: radius.md, padding: 12 },
  bannerText: { color: colors.white, fontFamily: fonts.semibold, fontSize: 13, flex: 1 },
  help: { fontFamily: fonts.text, fontSize: 12, color: colors.muted },
  player: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  pName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  pMeta: { fontFamily: fonts.text, fontSize: 12, color: colors.muted },
  editTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.navy900, textTransform: 'uppercase' },
  error: { color: colors.red600, fontFamily: fonts.medium, fontSize: 13, textAlign: 'center' },
});
