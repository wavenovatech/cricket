// Sponsors: title / powered-by shown big, then an auto-scrolling strip of the rest.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { imgUrl } from '@/lib/client';
import { sponsorVisitUrl } from '@/lib/engage';
import { colorFor, initials, SPONSOR_CATEGORY } from '@/lib/format';
import { colors, fonts, radius, shadow } from '@/lib/theme';
import type { Sponsor } from '@/lib/types';

export function SponsorLogo({ sponsor, size = 56 }: { sponsor: Sponsor; size?: number }) {
  const uri = imgUrl(sponsor.logo_url);
  if (uri) return <Image source={{ uri }} style={{ width: size * 1.6, height: size }} contentFit="contain" />;
  return (
    <View style={[styles.fallback, { width: size, height: size, borderRadius: size / 4, backgroundColor: colorFor(sponsor.name) }]}>
      <Text style={[styles.fallbackText, { fontSize: size * 0.36 }]}>{initials(sponsor.name)}</Text>
    </View>
  );
}

const open = (s: Sponsor) => {
  // Through the API so the sponsor's click count goes up.
  if (s.website) Linking.openURL(sponsorVisitUrl(s.id)).catch(() => {});
};

export function SponsorCarousel({ sponsors }: { sponsors: Sponsor[] }) {
  const headline = sponsors.filter((s) => s.category === 'title' || s.category === 'powered_by');
  const rest = sponsors.filter((s) => s.category !== 'title' && s.category !== 'powered_by');
  const listRef = useRef<FlatList<Sponsor>>(null);
  const [index, setIndex] = useState(0);

  // Gentle auto-scroll through the other sponsors.
  useEffect(() => {
    if (rest.length < 3) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % rest.length), 2800);
    return () => clearInterval(t);
  }, [rest.length]);
  useEffect(() => {
    if (rest.length >= 3) listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0 });
  }, [index, rest.length]);

  if (!sponsors.length) return null;
  return (
    <View style={{ gap: 12 }}>
      {headline.map((s) => (
        <Pressable key={s.id} onPress={() => open(s)} style={[styles.headline, s.category === 'title' && styles.title]}>
          <SponsorLogo sponsor={s} size={s.category === 'title' ? 60 : 48} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.cat, s.category === 'title' && { color: colors.gold }]}>{SPONSOR_CATEGORY[s.category] || s.category}</Text>
            <Text style={[styles.name, s.category === 'title' && { color: colors.white, fontSize: 22 }]} numberOfLines={1}>{s.name}</Text>
          </View>
        </Pressable>
      ))}
      {rest.length > 0 && (
        <FlatList
          ref={listRef}
          horizontal
          data={rest}
          keyExtractor={(s) => String(s.id)}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 10 }}
          getItemLayout={(_, i) => ({ length: 130, offset: 130 * i, index: i })}
          onScrollToIndexFailed={() => {}}
          renderItem={({ item }) => (
            <Pressable onPress={() => (item.website ? open(item) : router.push('/sponsors'))} style={styles.small}>
              <SponsorLogo sponsor={item} size={40} />
              <Text style={styles.smallName} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.smallCat} numberOfLines={1}>{SPONSOR_CATEGORY[item.category] || item.category}</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: 'center', justifyContent: 'center' },
  fallbackText: { color: colors.white, fontFamily: fonts.display },
  headline: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, ...shadow },
  title: { backgroundColor: colors.navy800, borderWidth: 1, borderColor: 'rgba(233,185,73,0.5)' },
  cat: { fontFamily: fonts.semibold, fontSize: 11, color: colors.green600, textTransform: 'uppercase', letterSpacing: 0.8 },
  name: { fontFamily: fonts.display, fontSize: 19, color: colors.navy900, textTransform: 'uppercase' },
  small: { width: 120, backgroundColor: colors.white, borderRadius: radius.md, padding: 12, alignItems: 'center', gap: 6, ...shadow },
  smallName: { fontFamily: fonts.semibold, fontSize: 12, color: colors.text },
  smallCat: { fontFamily: fonts.text, fontSize: 10, color: colors.muted },
});
