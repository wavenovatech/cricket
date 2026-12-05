// Team logo, or initials on a stable colour when there is no logo.
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { imgUrl } from '@/lib/client';
import { colorFor, initials } from '@/lib/format';
import { fonts } from '@/lib/theme';

type TeamLike = { name?: string | null; short_name?: string | null; logo_url?: string | null } | null | undefined;

export function TeamLogo({ team, size = 40 }: { team?: TeamLike; size?: number }) {
  const name = team?.name || 'TBD';
  const uri = imgUrl(team?.logo_url);
  const box = { width: size, height: size, borderRadius: size / 2 };
  if (uri) return <Image source={{ uri }} style={[box, styles.img]} contentFit="cover" transition={150} />;
  const label = (team?.short_name || initials(name)).slice(0, 3);
  return (
    <View style={[box, styles.fallback, { backgroundColor: team ? colorFor(name) : '#7a8599' }]}>
      <Text style={[styles.text, { fontSize: size * (label.length > 2 ? 0.32 : 0.38) }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  img: { backgroundColor: '#eef1f6' },
  fallback: { alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.85)' },
  text: { color: '#fff', fontFamily: fonts.display, letterSpacing: 0.5 },
});
