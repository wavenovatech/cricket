// Sponsors grouped by category (title first).
import { sponsorVisitUrl } from '@/lib/engage';
import { Ionicons } from '@expo/vector-icons';
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SectionHeader } from '@/components/SectionHeader';
import { SponsorLogo } from '@/components/SponsorCarousel';
import { EmptyState, ErrorState, SkeletonList } from '@/components/States';
import { SPONSOR_CATEGORY, SPONSOR_ORDER } from '@/lib/format';
import { useTournament } from '@/lib/tournament';
import { useApi } from '@/lib/hooks';
import { colors, fonts, radius, shadow } from '@/lib/theme';
import type { Sponsor } from '@/lib/types';

export default function SponsorsScreen() {
  const sel = useTournament();
  const s = useApi<Sponsor[]>(sel.resolved ? '/sponsors' : null, sel.tid ? { tournamentId: sel.tid } : undefined, ['sponsors']);
  if (s.loading && !s.data) return <SkeletonList count={4} height={80} />;
  if (s.error && !s.data) return <ErrorState message={s.error} onRetry={s.reload} />;
  const list = s.data || [];
  const cats = [...SPONSOR_ORDER, ...Array.from(new Set(list.map((x) => x.category))).filter((c) => !SPONSOR_ORDER.includes(c))];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16, gap: 22, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={s.refreshing} onRefresh={s.refresh} tintColor={colors.green600} colors={[colors.green600]} />}>
      <Text style={styles.intro}>With thanks to the families and businesses who make the tournament possible.</Text>
      {!list.length && <EmptyState icon="ribbon-outline" title="No sponsors yet" />}
      {cats.map((cat) => {
        const items = list.filter((x) => x.category === cat);
        if (!items.length) return null;
        const big = cat === 'title' || cat === 'powered_by';
        return (
          <View key={cat}>
            <SectionHeader title={SPONSOR_CATEGORY[cat] || cat} />
            <View style={[styles.grid, big && { flexDirection: 'column' }]}>
              {items.map((sp) => (
                <Pressable
                  key={sp.id}
                  disabled={!sp.website}
                  onPress={() => sp.website && Linking.openURL(sponsorVisitUrl(sp.id)).catch(() => {})}
                  style={[styles.card, big ? styles.bigCard : styles.smallCard, cat === 'title' && { backgroundColor: colors.navy900 }]}>
                  <SponsorLogo sponsor={sp} size={big ? 64 : 48} />
                  <Text style={[styles.name, big && { fontSize: 22 }, cat === 'title' && { color: colors.white }]} numberOfLines={2}>{sp.name}</Text>
                  {!!sp.website && (
                    <View style={styles.web}>
                      <Ionicons name="open-outline" size={12} color={colors.green600} />
                      <Text style={styles.webText}>Website</Text>
                    </View>
                  )}
                </Pressable>
              ))}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  intro: { fontFamily: fonts.text, fontSize: 14, color: colors.muted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, alignItems: 'center', gap: 8, ...shadow },
  bigCard: { paddingVertical: 22 },
  smallCard: { width: '48%', flexGrow: 1 },
  name: { fontFamily: fonts.display, fontSize: 17, color: colors.navy900, textTransform: 'uppercase', textAlign: 'center' },
  web: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  webText: { fontFamily: fonts.medium, fontSize: 12, color: colors.green600 },
});
