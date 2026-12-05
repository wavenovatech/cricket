// Registration: name, mobile (required), optional email, password.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { Button, Field } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/client';
import { finishAuth } from '@/lib/nav';
import { colors, fonts } from '@/lib/theme';

export default function RegisterScreen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { signIn } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', mobile: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = 'Enter your name';
    if (!form.mobile.trim()) e.mobile = 'Enter your mobile number';
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Enter a valid email';
    if (form.password.length < 8) e.password = 'Use at least 8 characters';
    setErrors(e);
    setError(null);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const r = await api.post('/auth/register', {
        name: form.name.trim(), email: form.email.trim() || null, mobile: form.mobile.trim() || null, password: form.password,
      });
      await signIn(r);
      finishAuth(from === 'login' ? 2 : 1);
    } catch (err: any) {
      setErrors(err.fields || {});
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 20, gap: 14 }} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.sub}>Register teams, get match alerts and manage your squad.</Text>
        <Field label="Full name" value={form.name} onChangeText={set('name')} autoCapitalize="words" error={errors.name} />
        <Field label="Mobile number" value={form.mobile} onChangeText={set('mobile')} keyboardType="phone-pad" autoComplete="tel" placeholder="98xxxxxxxx" error={errors.mobile} hint="Required. Use the number your captain adds you to the team with" />
        <Field label="Email (optional)" value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" error={errors.email} />
        <Field label="Password" value={form.password} onChangeText={set('password')} secureTextEntry autoComplete="new-password" error={errors.password} hint="At least 8 characters" />
        {!!error && <Text style={styles.error}>{error}</Text>}
        <Button title="Create account" onPress={submit} loading={busy} />
        <Pressable onPress={() => (from === 'login' ? router.back() : router.replace('/auth/login'))} style={{ alignSelf: 'center' }} hitSlop={6}>
          <Text style={styles.link}>Already registered? Log in</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.display, fontSize: 28, color: colors.navy900, textTransform: 'uppercase' },
  sub: { fontFamily: fonts.text, fontSize: 14, color: colors.muted, marginBottom: 4 },
  error: { color: colors.red600, fontFamily: fonts.medium, fontSize: 13 },
  link: { fontFamily: fonts.semibold, fontSize: 14, color: colors.green600 },
});
