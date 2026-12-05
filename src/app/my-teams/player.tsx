// Add a player to my team, or edit a player's profile.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { emptyPlayer, PlayerForm, playerFromApi, playerToApi, validatePlayer, type PlayerInput } from '@/components/PlayerForm';
import { ErrorState, SkeletonList } from '@/components/States';
import { Button } from '@/components/ui';
import { api } from '@/lib/client';
import { useApi } from '@/lib/hooks';
import { colors, fonts } from '@/lib/theme';
import { useToast } from '@/lib/toast';

export default function PlayerEditScreen() {
  const { teamId, playerId } = useLocalSearchParams<{ teamId: string; playerId?: string }>();
  const toast = useToast();
  const editing = !!playerId;
  const team = useApi<any>(editing ? `/me/teams/${teamId}` : null);
  const [value, setValue] = useState<PlayerInput | null>(editing ? null : emptyPlayer());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (editing && team.data && !value) {
      const p = team.data.players.find((x: any) => String(x.id) === playerId);
      if (p) setValue(playerFromApi(p));
    }
  }, [editing, team.data, value, playerId]);

  if (editing && team.loading && !value) return <SkeletonList count={2} />;
  if (editing && team.error && !value) return <ErrorState message={team.error} onRetry={team.reload} />;
  if (!value) return <ErrorState message="Player not found in this team." />;

  const save = async () => {
    const e = validatePlayer(value);
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      if (editing) {
        await api.patch(`/me/players/${playerId}`, playerToApi(value));
        toast({ title: 'Player saved', tone: 'success' });
      } else {
        await api.post(`/me/teams/${teamId}/players`, playerToApi(value));
        toast({ title: `${value.full_name} added to the squad`, tone: 'success' });
      }
      router.back();
    } catch (err: any) {
      setErrors({ ...(err.fields || {}), _: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: editing ? 'Edit player' : 'Add player' }} />
      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <PlayerForm value={value} onChange={setValue} errors={errors} />
        {!!errors._ && <Text style={styles.error}>{errors._}</Text>}
        <Button title={editing ? 'Save player' : 'Add to squad'} onPress={save} loading={busy} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.red600, fontFamily: fonts.medium, fontSize: 13, textAlign: 'center' },
});
