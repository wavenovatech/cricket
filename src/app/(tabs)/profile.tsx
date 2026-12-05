// Profile: sign in, my matches, my teams, notifications, scoring (staff), log out, delete account.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { TabHeader } from '@/components/TabHeader';
import { TeamLogo } from '@/components/TeamLogo';
import { Badge, Button } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { API_URL } from '@/lib/client';
import { TEAM_STATUS, USER_ROLE } from '@/lib/format';
import { colors, fonts, radius, shadow } from '@/lib/theme';

type IconName = keyof typeof Ionicons.glyphMap;

function MenuItem({ icon, label, href, onPress, badge, tone }: { icon: IconName; label: string; href?: Href; onPress?: () => void; badge?: string | number; tone?: 'danger' | 'green' }) {
  const color = tone === 'danger' ? colors.red600 : tone === 'green' ? colors.green600 : colors.navy800;
  return (
    <Pressable
      style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors.grey50 }]}
      onPress={onPress || (() => href && router.push(href))}>
      <View style={[styles.itemIcon, { backgroundColor: tone === 'danger' ? colors.red50 : tone === 'green' ? colors.green50 : colors.grey100 }]}>
        <Ionicons name={icon} size={19} color={color} />
      </View>
      <Text style={[styles.itemText, tone === 'danger' && { color: colors.red600 }]}>{label}</Text>
      {badge !== undefined && badge !== 0 && <View style={styles.count}><Text style={styles.countText}>{badge}</Text></View>}
      {tone !== 'danger' && <Ionicons name="chevron-forward" size={18} color={colors.grey300} />}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { user, teams, unread, isStaff, signOut } = useAuth();

  const confirmLogout = () => {
    Alert.alert('Log out?', 'You will stop receiving personal notifications on this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TabHeader title="Profile" subtitle={user ? USER_ROLE[user.role] || user.role : 'Welcome'} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
        {user ? (
          <View style={styles.userCard}>
            <Avatar name={user.name} url={user.avatar_url} size={64} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={styles.userName}>{user.name}</Text>
              {!!user.mobile && <Text style={styles.userMeta}>{user.mobile}</Text>}
              {!!user.email && <Text style={styles.userMeta}>{user.email}</Text>}
              <Badge text={(USER_ROLE[user.role] || user.role).toUpperCase()} tone={isStaff ? 'gold' : 'green'} style={{ marginTop: 4 }} />
            </View>
            <Pressable hitSlop={8} onPress={() => router.push('/profile/edit')} style={styles.editBtn}>
              <Ionicons name="create-outline" size={20} color={colors.navy800} />
            </Pressable>
          </View>
        ) : (
          <View style={styles.guest}>
            <Image source={require("../../../assets/images/logo.png")} style={{ width: 72, height: 72 }} contentFit="contain" />
            <Text style={styles.guestTitle}>Join the Samaj league</Text>
            <Text style={styles.guestText}>Log in to register your team, follow match alerts and manage your squad.</Text>
            <Button title="Log in" icon="log-in-outline" onPress={() => router.push('/auth/login')} style={{ alignSelf: 'stretch' }} />
            <Button title="Create an account" variant="secondary" onPress={() => router.push('/auth/register')} style={{ alignSelf: 'stretch' }} />
          </View>
        )}

        {user && (
          <>
            <View style={styles.menu}>
              <MenuItem icon="baseball-outline" label="My Matches" href="/my-cricket" tone="green" />
              <MenuItem icon="shield-outline" label="My teams" href="/my-teams" badge={teams.length || undefined} />
              <MenuItem icon="add-circle-outline" label="Create your team" href="/my-teams/create" tone="green" />
              <MenuItem icon="notifications-outline" label="Notifications" href="/notifications" badge={unread || undefined} />
              {isStaff && <MenuItem icon="clipboard-outline" label="Score matches" href="/scoring" />}
            </View>

            {teams.length > 0 && (
              <View style={styles.menu}>
                {teams.slice(0, 3).map((t) => (
                  <Pressable key={t.id} style={styles.item} onPress={() => router.push(`/my-teams/${t.id}`)}>
                    <TeamLogo team={t} size={34} />
                    <Text style={styles.itemText} numberOfLines={1}>{t.name}</Text>
                    <Badge text={TEAM_STATUS[t.status] || t.status} tone={t.status === 'approved' ? 'green' : t.status === 'pending' ? 'amber' : 'red'} />
                  </Pressable>
                ))}
              </View>
            )}
          </>
        )}

        <View style={styles.menu}>
          <MenuItem icon="trophy-outline" label="Tournament & rules" onPress={() => router.push({ pathname: '/tournament', params: { section: 'rules' } })} />
          <MenuItem icon="ribbon-outline" label="Sponsors" href="/sponsors" />
          {user && <MenuItem icon="log-out-outline" label="Log out" onPress={confirmLogout} tone="danger" />}
          {user && <MenuItem icon="trash-outline" label="Delete account" href="/profile/delete" tone="danger" />}
        </View>

        <Text style={styles.footer}>CJS Cricket · Chopanekda Jain Samaj{__DEV__ ? `\nAPI ${API_URL}` : ''}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  userCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, ...shadow },
  userName: { fontFamily: fonts.display, fontSize: 24, color: colors.navy900, textTransform: 'uppercase' },
  userMeta: { fontFamily: fonts.text, fontSize: 13, color: colors.muted },
  editBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.grey100, alignItems: 'center', justifyContent: 'center' },
  guest: { alignItems: 'center', gap: 10, backgroundColor: colors.white, borderRadius: radius.lg, padding: 20, ...shadow },
  guestTitle: { fontFamily: fonts.display, fontSize: 24, color: colors.navy900, textTransform: 'uppercase' },
  guestText: { fontFamily: fonts.text, fontSize: 14, color: colors.muted, textAlign: 'center', marginBottom: 6 },
  menu: { backgroundColor: colors.white, borderRadius: radius.lg, overflow: 'hidden', ...shadow },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  itemIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  itemText: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  count: { minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.live, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  countText: { color: colors.white, fontFamily: fonts.bold, fontSize: 11 },
  footer: { textAlign: 'center', fontFamily: fonts.text, fontSize: 12, color: colors.grey500 },
});
