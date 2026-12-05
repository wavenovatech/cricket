// Person photo, or initials on a stable colour.
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { imgUrl } from '@/lib/client';
import { colorFor, initials } from '@/lib/format';
import { fonts } from '@/lib/theme';

export function Avatar({ name, url, size = 40 }: { name?: string | null; url?: string | null; size?: number }) {
  const uri = imgUrl(url);
  const box = { width: size, height: size, borderRadius: size / 2 };
  if (uri) return <Image source={{ uri }} style={[box, { backgroundColor: '#eef1f6' }]} contentFit="cover" transition={150} />;
  return (
    <View style={[box, styles.fallback, { backgroundColor: colorFor(name || '') }]}>
      <Text style={[styles.text, { fontSize: size * 0.38 }]}>{initials(name || '')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: 'center', justifyContent: 'center' },
  text: { color: '#fff', fontFamily: fonts.semibold },
});
