// Log in with mobile number or email + password.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Field } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/client';
import { finishAuth } from '@/lib/nav';
import { colors, fonts } from '@/lib/theme';
import type { User } from '@/lib/types';

type Session = { token: string; user: User };

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (!identifier.trim() || !password) return setError('Enter your mobile number or email, and your password');
    setBusy(true);
    try {
      const r = await api.post<Session>('/auth/login', { identifier: identifier.trim(), password });
      await signIn(r);
      finishAuth();
    } catch (e: any) {
      setError(e.fields?.identifier || e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 20, gap: 18 }} keyboardShouldPersistTaps="handled">
        <View style={styles.brand}>
          <Image source={require('../../../assets/images/logo.png')} style={styles.logo} contentFit="contain" accessibilityLabel="Chopanekda Jain Samaj" />
          <Text style={styles.title}>CJS Cricket</Text>
          <Text style={styles.sub}>Chopanekda Jain Samaj Premier League</Text>
        </View>
        <View style={{ gap: 14 }}>
          <Field
            label="Mobile number or email"
            value={identifier}
            onChangeText={setIdentifier}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="username"
            placeholder="98xxxxxxxx or name@email.com"
          />
          <View>
            <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry={!show} autoComplete="password" onSubmitEditing={submit} />
            <Pressable onPress={() => setShow((s) => !s)} style={styles.eye} hitSlop={8} accessibilityLabel={show ? 'Hide password' : 'Show password'}>
              <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.grey500} />
            </Pressable>
          </View>
          {!!error && <Text style={styles.error}>{error}</Text>}
          <Button title="Log in" onPress={submit} loading={busy} />
        </View>
        <View style={styles.links}>
          <Pressable onPress={() => router.push('/auth/register?from=login')} hitSlop={6}>
            <Text style={styles.link}>New here? Create an account</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/auth/forgot?from=login')} hitSlop={6}>
            <Text style={styles.linkMuted}>Forgot password?</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: 'center', gap: 4, paddingVertical: 8 },
  logo: { width: 96, height: 96, marginBottom: 6 },
  title: { fontFamily: fonts.display, fontSize: 30, color: colors.navy900, textTransform: 'uppercase' },
  sub: { fontFamily: fonts.text, fontSize: 13, color: colors.muted },
  links: { alignItems: 'center', gap: 14, marginTop: 6 },
  link: { fontFamily: fonts.semibold, fontSize: 14, color: colors.green600 },
  linkMuted: { fontFamily: fonts.semibold, fontSize: 14, color: colors.grey600 },
  eye: { position: 'absolute', right: 14, top: 38 },
  error: { color: colors.red600, fontFamily: fonts.medium, fontSize: 13 },
});
