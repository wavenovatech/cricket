// Forgot password: organisers set a new one from the admin panel.
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui';
import { colors, fonts, radius } from '@/lib/theme';

export default function ForgotScreen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 20, gap: 16 }}>
      <Text style={styles.title}>Forgot your password?</Text>
      <View style={styles.card}>
        <Ionicons name="people-outline" size={26} color={colors.green600} />
        <Text style={styles.body}>
          Contact the tournament organisers with the mobile number or email on your account. They will set a new
          password for you. You can change it later from Profile.
        </Text>
      </View>
      <Button title="Back to login" onPress={() => (from === 'login' ? router.back() : router.replace('/auth/login'))} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.display, fontSize: 28, color: colors.navy900, textTransform: 'uppercase' },
  card: { flexDirection: 'row', gap: 12, backgroundColor: colors.white, borderRadius: radius.lg, padding: 16, alignItems: 'flex-start' },
  body: { flex: 1, fontFamily: fonts.text, fontSize: 14, lineHeight: 21, color: colors.grey700 },
});
