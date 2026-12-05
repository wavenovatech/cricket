// Notifications list: tap opens the match/team; mark one or all as read.
import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import { useEffect } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { EmptyState, ErrorState, SkeletonList } from '@/components/States';
import { Button } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { api, realtime } from '@/lib/client';
import { formatDateTime } from '@/lib/format';
import { useApi } from '@/lib/hooks';
import { routeForData } from '@/lib/push';
import { colors, fonts, radius } from '@/lib/theme';
import type { Notification } from '@/lib/types';

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  team_status: 'shield-checkmark',
  team_request: 'person-add',
  match_started: 'radio',
  match_result: 'ribbon',
  match_reminder: 'alarm',
  schedule: 'calendar',
  fixtures: 'calendar',
  announcement: 'megaphone',
  champion: 'trophy',
  tournament: 'trophy',
  scorer: 'clipboard',
  admin: 'information-circle',
};

export default function NotificationsScreen() {
  const { user, setUnread } = useAuth();
  const list = useApi<{ items: Notification[]; unread: number }>(user ? '/me/notifications' : null);
  const { refetch, setData } = list;

  // New notifications arrive over the socket: refetch so the list stays complete.
  useEffect(() => realtime().on('notification', () => refetch()), [refetch]);
  useEffect(() => {
    if (list.data) setUnread(list.data.unread);
  }, [list.data, setUnread]);

  const markRead = async (ids?: number[]) => {
    setData((d) => d && {
      unread: ids ? d.items.filter((n) => !n.is_read && !ids.includes(n.id)).length : 0,
      items: d.items.map((n) => (!ids || ids.includes(n.id) ? { ...n, is_read: true } : n)),
    });
    try {
      await api.post('/me/notifications/read', ids ? { ids } : {});
    } catch {
      refetch();
    }
  };

  if (!user) {
    return (
      <EmptyState icon="notifications-off-outline" title="Log in to see notifications" action="Log in" onAction={() => router.replace('/auth/login')} />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen
        options={{
          headerRight: () => list.data?.unread ? (
            <Pressable onPress={() => markRead()} hitSlop={8}>
              <Text style={{ color: colors.green500, fontFamily: fonts.semibold }}>Mark all read</Text>
            </Pressable>
          ) : null,
        }}
      />
      {list.loading && !list.data ? (
        <SkeletonList count={5} height={70} />
      ) : list.error && !list.data ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : (
        <FlatList
          data={list.data?.items || []}
          keyExtractor={(n) => String(n.id)}
          contentContainerStyle={{ padding: 16, gap: 10, flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} tintColor={colors.green600} colors={[colors.green600]} />}
          ListEmptyComponent={<EmptyState icon="notifications-outline" title="You're all caught up" message="Match alerts, team approvals and announcements show up here." />}
          ListFooterComponent={list.data?.unread ? <Button title="Mark all as read" variant="secondary" onPress={() => markRead()} style={{ marginTop: 8 }} /> : undefined}
          renderItem={({ item: n }) => {
            const data = typeof n.data === 'string' ? safeParse(n.data) : n.data;
            const href = routeForData(data);
            return (
              <Pressable
                style={[styles.item, !n.is_read && styles.unread]}
                onPress={() => {
                  if (!n.is_read) markRead([n.id]);
                  if (href && href !== '/notifications') router.push(href as any);
                }}>
                <View style={[styles.icon, !n.is_read && { backgroundColor: colors.green600 }]}>
                  <Ionicons name={ICONS[n.type] || 'notifications'} size={18} color={n.is_read ? colors.grey600 : colors.white} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.title, !n.is_read && { fontFamily: fonts.bold }]}>{n.title}</Text>
                  {!!n.body && <Text style={styles.body}>{n.body}</Text>}
                  <Text style={styles.time}>{formatDateTime(n.created_at)}</Text>
                </View>
                {!n.is_read && <View style={styles.dot} />}
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}

function safeParse(s: string) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', gap: 12, backgroundColor: colors.white, borderRadius: radius.md, padding: 14, alignItems: 'flex-start' },
  unread: { borderLeftWidth: 3, borderLeftColor: colors.green500 },
  icon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.grey100, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  body: { fontFamily: fonts.text, fontSize: 13, color: colors.grey700 },
  time: { fontFamily: fonts.text, fontSize: 11, color: colors.muted, marginTop: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.live, marginTop: 6 },
});
