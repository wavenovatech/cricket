// Edit profile: photo, name, email, mobile; set or change password.
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ImagePickerField } from '@/components/ImagePickerField';
import { SectionHeader } from '@/components/SectionHeader';
import { EmptyState } from '@/components/States';
import { Button, Card, Field } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/client';
import { colors, fonts } from '@/lib/theme';
import type { User } from '@/lib/types';

export default function EditProfileScreen() {
  const { user, setUser, signIn } = useAuth();
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', mobile: user?.mobile || '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ current: '', next: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  if (!user) return <EmptyState icon="person-outline" title="Please log in" action="Log in" onAction={() => router.replace('/auth/login')} />;

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    setErrors({});
    if (form.name.trim().length < 2) return setErrors({ name: 'Enter your name' });
    if (!form.email.trim() && !form.mobile.trim()) return setErrors({ email: 'Keep at least an email or a mobile number' });
    setBusy(true);
    try {
      const r = await api.patch<{ user: User }>('/auth/me', {
        name: form.name.trim(),
        email: form.email.trim() || null,
        mobile: form.mobile.trim() || null,
      });
      setUser(r.user);
      router.back();
    } catch (e: any) {
      setErrors({ ...(e.fields || {}), _: e.message });
    } finally {
      setBusy(false);
    }
  };

  const uploadAvatar = async (asset: { uri: string; fileName?: string | null; mimeType?: string | null }) => {
    const type = asset.mimeType || 'image/jpeg';
    const name = asset.fileName || `avatar.${type.split('/')[1] || 'jpg'}`;
    const form = new FormData();
    if (Platform.OS === 'web') {
      const blob = await (await fetch(asset.uri)).blob();
      form.append('file', new File([blob], name, { type }));
    } else {
      form.append('file', { uri: asset.uri, name, type } as any);
    }
    const r = await api.post<{ user: User }>('/auth/me/avatar', form);
    setUser(r.user);
  };

  const changePassword = async () => {
    setPwError(null);
    if (pw.next.length < 8) return setPwError('Use at least 8 characters');
    setPwBusy(true);
    try {
      const r = await api.post('/auth/me/password', { current_password: pw.current || undefined, password: pw.next });
      await signIn(r);
      setPw({ current: '', next: '' });
      Alert.alert('Password saved', 'Other devices have been logged out.');
    } catch (e: any) {
      setPwError(e.fields?.password || e.message);
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center' }}>
          <ImagePickerField value={user.avatar_url} onChange={() => {}} onPicked={uploadAvatar} folder="avatars" name={user.name} size={96} label="Tap to change photo" />
        </View>
        <Card style={{ gap: 14 }}>
          <Field label="Name" value={form.name} onChangeText={set('name')} autoCapitalize="words" error={errors.name} />
          <Field label="Email" value={form.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" error={errors.email} />
          <Field label="Mobile" value={form.mobile} onChangeText={set('mobile')} keyboardType="phone-pad" error={errors.mobile} />
          {!!errors._ && <Text style={styles.error}>{errors._}</Text>}
          <Button title="Save changes" onPress={save} loading={busy} />
        </Card>

        <View>
          <SectionHeader title={user.has_password ? 'Change password' : 'Set a password'} />
          <Card style={{ gap: 14 }}>
            {user.has_password && (
              <Field label="Current password" value={pw.current} onChangeText={(t) => setPw((p) => ({ ...p, current: t }))} secureTextEntry />
            )}
            <Field label="New password" value={pw.next} onChangeText={(t) => setPw((p) => ({ ...p, next: t }))} secureTextEntry hint="At least 8 characters" />
            {!!pwError && <Text style={styles.error}>{pwError}</Text>}
            <Button title="Save password" variant="navy" onPress={changePassword} loading={pwBusy} />
          </Card>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.red600, fontFamily: fonts.medium, fontSize: 13 },
});
