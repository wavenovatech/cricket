// Teams I own, with approval status.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { EmptyState, ErrorState, SkeletonList } from '@/components/States';
import { TeamLogo } from '@/components/TeamLogo';
import { Badge, Button } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { TEAM_STATUS } from '@/lib/format';
import { useApi } from '@/lib/hooks';
import { colors, fonts, radius, shadow } from '@/lib/theme';

const statusTone = (s: string) => (s === 'approved' ? 'green' : s === 'pending' ? 'amber' : 'red') as 'green' | 'amber' | 'red';

export default function MyTeamsScreen() {
  const { user } = useAuth();
  const teams = useApi<any[]>(user ? '/me/teams' : null, undefined, ['teams']);
  const { refetch } = teams;
  useFocusEffect(useCallback(() => {
    refetch();
  }, [refetch]));

  if (!user) return <EmptyState icon="shield-outline" title="Log in to manage your teams" action="Log in" onAction={() => router.replace('/auth/login')} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={() => router.push('/my-teams/create')} hitSlop={8} accessibilityLabel="Create team">
              <Ionicons name="add-circle-outline" size={26} color={colors.white} />
            </Pressable>
          ),
        }}
      />
      {teams.loading && !teams.data ? (
        <SkeletonList count={3} height={80} />
      ) : teams.error && !teams.data ? (
        <ErrorState message={teams.error} onRetry={teams.reload} />
      ) : (
        <FlatList
          data={teams.data || []}
          keyExtractor={(t) => String(t.id)}
          contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={teams.refreshing} onRefresh={teams.refresh} tintColor={colors.green600} colors={[colors.green600]} />}
          ListEmptyComponent={
            <EmptyState icon="shield-outline" title="You have no teams yet" message="Create your team, add your squad and send it for approval." action="Create team" onAction={() => router.push('/my-teams/create')} />
          }
          ListFooterComponent={teams.data?.length ? <Button title="Create another team" icon="add" variant="secondary" onPress={() => router.push('/my-teams/create')} /> : undefined}
          renderItem={({ item: t }) => (
            <Pressable style={styles.card} onPress={() => router.push(`/my-teams/${t.id}`)}>
              <TeamLogo team={t} size={52} />
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.name} numberOfLines={1}>{t.name}</Text>
                <Text style={styles.meta} numberOfLines={1}>{t.tournament_name}{t.group_name ? ` · ${t.group_name}` : ''}</Text>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  <Badge text={TEAM_STATUS[t.status] || t.status} tone={statusTone(t.status)} />
                  <Text style={styles.meta}>{t.player_count} players</Text>
                </View>
                {!!t.status_reason && <Text style={styles.reason} numberOfLines={2}>{t.status_reason}</Text>}
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.grey300} />
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, ...shadow },
  name: { fontFamily: fonts.display, fontSize: 20, color: colors.navy900, textTransform: 'uppercase' },
  meta: { fontFamily: fonts.text, fontSize: 12, color: colors.muted },
  reason: { fontFamily: fonts.text, fontSize: 12, color: colors.red600 },
});
