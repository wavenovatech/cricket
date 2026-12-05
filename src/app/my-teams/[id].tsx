// Manage my team: status, details, squad (add/edit/remove, C/VC), fixtures and record.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { ImagePickerField } from '@/components/ImagePickerField';
import { MatchCard } from '@/components/MatchCard';
import { RecordStrip } from '@/components/RecordStrip';
import { SectionHeader } from '@/components/SectionHeader';
import { ErrorState, SkeletonList } from '@/components/States';
import { Badge, Button, Card, Field } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/client';
import { PLAYER_ROLE, TEAM_STATUS } from '@/lib/format';
import { useApi } from '@/lib/hooks';
import { colors, fonts, radius } from '@/lib/theme';
import { useToast } from '@/lib/toast';

const STATUS_HELP: Record<string, string> = {
  pending: 'Waiting for the organisers to approve your team.',
  approved: 'Your team is approved and part of the tournament.',
  rejected: 'Your team was not approved. Edit the details and save to send it for approval again.',
  suspended: 'This team is suspended. Please contact the organisers.',
};

export default function ManageTeamScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { refreshMe } = useAuth();
  const toast = useToast();
  const team = useApi<any>(`/me/teams/${id}`, undefined, ['teams', 'players', 'matches', 'standings']);
  const { refetch } = team;
  useFocusEffect(useCallback(() => {
    refetch();
  }, [refetch]));

  const [form, setForm] = useState<{ name: string; short_name: string; logo_url: string | null; description: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const t = team.data;
  useEffect(() => {
    if (t && !form) setForm({ name: t.name, short_name: t.short_name || '', logo_url: t.logo_url, description: t.description || '' });
  }, [t, form]);

  if (team.loading && !t) return <SkeletonList count={3} />;
  if (team.error && !t) return <ErrorState message={team.error} onRetry={team.reload} />;
  if (!t || !form) return null;

  const locked = t.status === 'suspended';
  const dirty = form.name !== t.name || form.short_name !== (t.short_name || '') || form.logo_url !== t.logo_url || form.description !== (t.description || '');

  const patch = async (body: Record<string, unknown>, msg?: string) => {
    setBusy(true);
    setErrors({});
    try {
      const updated = await api.patch(`/me/teams/${t.id}`, body);
      team.setData((d: any) => ({ ...d, ...updated }));
      setForm({ name: updated.name, short_name: updated.short_name || '', logo_url: updated.logo_url, description: updated.description || '' });
      if (msg) toast({ title: msg, tone: 'success' });
      refreshMe().catch(() => {});
      refetch();
    } catch (e: any) {
      setErrors({ ...(e.fields || {}), _: e.message });
    } finally {
      setBusy(false);
    }
  };

  const saveDetails = () => {
    if (form.name.trim().length < 2) return setErrors({ name: 'Enter the team name' });
    patch({
      name: form.name.trim(),
      short_name: form.short_name.trim().toUpperCase() || null,
      logo_url: form.logo_url,
      description: form.description.trim() || null,
    }, t.status === 'rejected' ? 'Saved and sent for approval again' : 'Team details saved');
  };

  const setRole = (playerId: number, role: 'captain' | 'vice') => {
    const body = role === 'captain'
      ? { captain_id: t.captain_id === playerId ? null : playerId, ...(t.vice_captain_id === playerId ? { vice_captain_id: null } : {}) }
      : { vice_captain_id: t.vice_captain_id === playerId ? null : playerId, ...(t.captain_id === playerId ? { captain_id: null } : {}) };
    patch(body);
  };

  const remove = (p: any) => {
    Alert.alert('Remove player?', `Remove ${p.full_name} from ${t.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive', onPress: async () => {
          try {
            const updated = await api.del(`/me/teams/${t.id}/players/${p.id}`);
            team.setData((d: any) => ({ ...d, ...updated }));
          } catch (e: any) {
            Alert.alert('Could not remove', e.message);
          }
        },
      },
    ]);
  };

  const limit = t.squad_limit || 15;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 48 }}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={team.refreshing} onRefresh={team.refresh} tintColor={colors.green600} colors={[colors.green600]} />}>
      <Stack.Screen options={{ title: t.short_name || 'Manage Team' }} />

      <View style={[styles.status, t.status === 'approved' ? styles.ok : t.status === 'pending' ? styles.pending : styles.bad]}>
        <Ionicons
          name={t.status === 'approved' ? 'checkmark-circle' : t.status === 'pending' ? 'time' : 'alert-circle'}
          size={22}
          color={t.status === 'approved' ? colors.green700 : t.status === 'pending' ? '#b54708' : colors.red600}
        />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.statusTitle}>{TEAM_STATUS[t.status] || t.status}</Text>
          <Text style={styles.statusText}>{STATUS_HELP[t.status]}</Text>
          {!!t.status_reason && <Text style={[styles.statusText, { fontFamily: fonts.semibold }]}>Reason: {t.status_reason}</Text>}
        </View>
      </View>

      {t.status === 'approved' && (
        <View style={styles.recordWrap}>
          <Text style={styles.recordTitle}>{t.tournament_name}{t.group_name ? ` · ${t.group_name}` : ''}</Text>
          <RecordStrip record={t.record} />
          <Pressable onPress={() => router.push(`/team/${t.id}`)} style={{ alignSelf: 'center', marginTop: 8 }}>
            <Text style={styles.link}>View public team page</Text>
          </Pressable>
        </View>
      )}

      <View>
        <SectionHeader title="Team details" />
        <Card style={{ gap: 14 }}>
          <ImagePickerField value={form.logo_url} onChange={(u) => setForm({ ...form, logo_url: u })} folder="teams" name={form.name} label="Team logo" />
          <Field label="Team name" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} error={errors.name} editable={!locked} />
          <Field label="Short name" value={form.short_name} onChangeText={(v) => setForm({ ...form, short_name: v.toUpperCase() })} maxLength={6} error={errors.short_name} editable={!locked} />
          <Field label="About the team" value={form.description} onChangeText={(v) => setForm({ ...form, description: v })} multiline error={errors.description} editable={!locked} />
          {!!errors._ && <Text style={styles.error}>{errors._}</Text>}
          <Button title="Save details" onPress={saveDetails} loading={busy} disabled={!dirty || locked} />
        </Card>
      </View>

      <View>
        <SectionHeader title={`Squad (${t.players.length}/${limit})`} />
        <Card style={{ padding: 0 }}>
          {t.players.map((p: any) => (
            <View key={p.id} style={styles.player}>
              <Avatar name={p.full_name} url={p.photo_url} size={42} />
              <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: '/my-teams/player', params: { teamId: String(t.id), playerId: String(p.id) } })}>
                <Text style={styles.pName} numberOfLines={1}>{p.full_name}</Text>
                <Text style={styles.pMeta} numberOfLines={1}>
                  {PLAYER_ROLE[p.role] || p.role}{p.jersey_number != null ? ` · #${p.jersey_number}` : ''}{p.tshirt_size ? ` · ${p.tshirt_size}` : ''}{p.mobile ? ` · ${p.mobile}` : ''}
                </Text>
              </Pressable>
              <Pressable onPress={() => setRole(p.id, 'captain')} disabled={busy || locked} hitSlop={4}>
                <Badge text="C" tone={t.captain_id === p.id ? 'gold' : 'grey'} />
              </Pressable>
              <Pressable onPress={() => setRole(p.id, 'vice')} disabled={busy || locked} hitSlop={4}>
                <Badge text="VC" tone={t.vice_captain_id === p.id ? 'navy' : 'grey'} />
              </Pressable>
              <Pressable onPress={() => remove(p)} hitSlop={6} disabled={locked}>
                <Ionicons name="trash-outline" size={19} color={colors.red600} />
              </Pressable>
            </View>
          ))}
          {!t.players.length && <Text style={[styles.pMeta, { padding: 14 }]}>No players yet. Add your squad below.</Text>}
        </Card>
        {t.players.length < limit && !locked && (
          <Button
            title="Add player"
            icon="person-add-outline"
            variant="secondary"
            style={{ marginTop: 10 }}
            onPress={() => router.push({ pathname: '/my-teams/player', params: { teamId: String(t.id) } })}
          />
        )}
      </View>

      {t.status === 'approved' && (
        <View>
          <SectionHeader title="Fixtures & results" />
          <View style={{ gap: 12 }}>
            {t.fixtures?.length ? t.fixtures.map((m: any) => <MatchCard key={m.id} match={m} />) : <Card><Text style={styles.pMeta}>Fixtures will appear once the schedule is out.</Text></Card>}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  status: { flexDirection: 'row', gap: 12, borderRadius: radius.lg, padding: 14, borderWidth: 1 },
  ok: { backgroundColor: colors.green50, borderColor: colors.green100 },
  pending: { backgroundColor: colors.amber50, borderColor: '#fedf89' },
  bad: { backgroundColor: colors.red50, borderColor: '#fecdca' },
  statusTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  statusText: { fontFamily: fonts.text, fontSize: 13, color: colors.grey700 },
  recordWrap: { backgroundColor: colors.navy900, borderRadius: radius.lg, padding: 14 },
  recordTitle: { color: colors.grey300, fontFamily: fonts.medium, fontSize: 12, textAlign: 'center' },
  link: { color: colors.green500, fontFamily: fonts.semibold, fontSize: 13 },
  player: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  pName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  pMeta: { fontFamily: fonts.text, fontSize: 12, color: colors.muted },
  error: { color: colors.red600, fontFamily: fonts.medium, fontSize: 13 },
});
