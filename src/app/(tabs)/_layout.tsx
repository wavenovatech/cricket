import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { colors, fonts } from '@/lib/theme';

type IconName = keyof typeof Ionicons.glyphMap;
const icon = (active: IconName, inactive: IconName) =>
  ({ color, focused }: { color: any; focused: boolean }) => <Ionicons name={focused ? active : inactive} size={23} color={color} />;

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { isStaff } = useAuth();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.green600,
        tabBarInactiveTintColor: colors.grey500,
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11 },
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          height: 64 + insets.bottom,
          paddingTop: 4,
          paddingBottom: Math.max(insets.bottom, 6),
        },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home', 'home-outline') }} />
      <Tabs.Screen name="matches" options={{ title: 'Matches', tabBarIcon: icon('baseball', 'baseball-outline') }} />
      <Tabs.Screen name="teams" options={{ title: 'Teams', tabBarIcon: icon('shield', 'shield-outline') }} />
      <Tabs.Screen name="tournament" options={{ title: 'Tournament', tabBarIcon: icon('trophy', 'trophy-outline') }} />
      <Tabs.Screen
        name="score"
        options={{ title: 'Score', href: isStaff ? undefined : null, tabBarIcon: icon('clipboard', 'clipboard-outline') }}
      />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person-circle', 'person-circle-outline') }} />
    </Tabs>
  );
}
