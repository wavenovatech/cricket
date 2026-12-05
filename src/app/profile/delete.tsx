// Delete my account (required by Google Play for apps with sign-up). Same rules as the website:
// password + typing DELETE. Removes the login, photo and personal notifications; team and match
// records stay in the tournament history.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { EmptyState } from '@/components/States';
import { Button, Card, Field } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/client';
import { colors, fonts, radius } from '@/lib/theme';

const REMOVED = [
  'Your login (mobile, email and password)',
  'Your profile photo',
  'Your personal notifications',
];
const KEPT = [
  'Teams, squads and match scores stay in the tournament history',
  'Your player record stays, as the captain added it',
];

export default function DeleteAccountScreen() {
  const { user, signOut } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!user) return <EmptyState icon="person-outline" title="Please log in" action="Log in" onAction={() => router.replace('/auth/login')} />;

  const ready = password.length > 0 && confirm.trim().toUpperCase() === 'DELETE';

  const remove = async () => {
    setError(null);
    if (!ready) return setError('Enter your password and type DELETE to confirm');
    setBusy(true);
    try {
      await api.post('/auth/me/delete', { password });
      await signOut();
      router.replace('/');
      Alert.alert('Account deleted', 'Your account has been deleted.');
    } catch (e: any) {
      setError(e?.fields?.password || e?.message || 'Could not delete your account');
    } finally {
      setBusy(false);
    }
  };

  const ask = () => Alert.alert('Delete your account?', 'This cannot be undone.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: remove },
  ]);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <View style={styles.warn}>
          <Ionicons name="warning-outline" size={22} color={colors.red600} />
          <Text style={styles.warnText}>Deleting your account is permanent and cannot be undone.</Text>
        </View>

        <Card>
          <Text style={styles.h}>What is deleted</Text>
          {REMOVED.map((t) => <Bullet key={t} icon="close-circle" color={colors.red600} text={t} />)}
          <Text style={[styles.h, { marginTop: 12 }]}>What stays</Text>
          {KEPT.map((t) => <Bullet key={t} icon="checkmark-circle" color={colors.green600} text={t} />)}
        </Card>

        <Card>
          <View style={{ gap: 12 }}>
            <Field label="Your password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="current-password" />
            <Field label='Type "DELETE" to confirm' value={confirm} onChangeText={setConfirm} autoCapitalize="characters" autoCorrect={false} placeholder="DELETE" />
            {!!error && <Text style={styles.error}>{error}</Text>}
            <Button title="Delete my account" icon="trash-outline" variant="danger" loading={busy} disabled={!ready || busy} onPress={ask} />
            <Button title="Cancel" variant="secondary" onPress={() => router.back()} />
          </View>
        </Card>

        <Text style={styles.note}>
          Forgot your password? Ask the tournament organisers to reset it, or email info@chopanekdajainsamaj.com to request deletion.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Bullet({ icon, color, text }: { icon: keyof typeof Ionicons.glyphMap; color: string; text: string }) {
  return (
    <View style={styles.bullet}>
      <Ionicons name={icon} size={17} color={color} style={{ marginTop: 2 }} />
      <Text style={styles.bulletText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  warn: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.red50, borderRadius: radius.md, padding: 14 },
  warnText: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.red600 },
  h: { fontFamily: fonts.semibold, fontSize: 13, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
  bullet: { flexDirection: 'row', gap: 8, paddingVertical: 4 },
  bulletText: { flex: 1, fontFamily: fonts.text, fontSize: 14, color: colors.text, lineHeight: 20 },
  error: { fontFamily: fonts.semibold, fontSize: 13, color: colors.red600 },
  note: { fontFamily: fonts.text, fontSize: 12, color: colors.muted, textAlign: 'center', lineHeight: 18 },
});
