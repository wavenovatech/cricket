// Tap to choose a photo from the library, upload it, and hand back the URL.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { imgUrl, uploadImage } from '@/lib/client';
import { colorFor, initials } from '@/lib/format';
import { colors, fonts } from '@/lib/theme';

type Props = {
  value?: string | null;
  onChange: (url: string | null) => void;
  folder: 'teams' | 'players' | 'avatars';
  name?: string;
  size?: number;
  label?: string;
  /** Upload is done by the caller (e.g. POST /auth/me/avatar). */
  onPicked?: (asset: ImagePicker.ImagePickerAsset) => Promise<void>;
};

export function ImagePickerField({ value, onChange, folder, name = '', size = 84, label, onPicked }: Props) {
  const [busy, setBusy] = useState(false);

  const pick = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission needed', 'Allow photo access to choose a picture.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      if (res.canceled || !res.assets?.[0]) return;
      setBusy(true);
      const asset = res.assets[0];
      if (onPicked) await onPicked(asset);
      else onChange(await uploadImage(asset, folder));
    } catch (e: any) {
      Alert.alert('Upload failed', e?.message || 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const uri = imgUrl(value);
  const box = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <Pressable onPress={pick} disabled={busy} accessibilityLabel={label || 'Choose photo'}>
        {uri ? (
          <Image source={{ uri }} style={[box, { backgroundColor: colors.grey100 }]} contentFit="cover" />
        ) : (
          <View style={[box, styles.empty, name ? { backgroundColor: colorFor(name) } : null]}>
            {name ? (
              <Text style={[styles.initials, { fontSize: size * 0.34 }]}>{initials(name)}</Text>
            ) : (
              <Ionicons name="image-outline" size={size * 0.36} color={colors.grey500} />
            )}
          </View>
        )}
        <View style={styles.cam}>
          {busy ? <ActivityIndicator size="small" color={colors.white} /> : <Ionicons name="camera" size={14} color={colors.white} />}
        </View>
      </Pressable>
      {!!label && <Text style={styles.label}>{label}</Text>}
      {!!value && !onPicked && (
        <Pressable onPress={() => onChange(null)} hitSlop={6}>
          <Text style={styles.remove}>Remove</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { backgroundColor: colors.grey100, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed' },
  initials: { color: colors.white, fontFamily: fonts.semibold },
  cam: {
    position: 'absolute', right: 0, bottom: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.green600,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white,
  },
  label: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  remove: { fontFamily: fonts.medium, fontSize: 12, color: colors.red600 },
});
