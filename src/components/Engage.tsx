// Match page extras: fan poll, WhatsApp share, match photos and a sponsor strip.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Card } from '@/components/ui';
import { SponsorLogo } from '@/components/SponsorCarousel';
import { TeamLogo } from '@/components/TeamLogo';
import { useApi } from '@/lib/hooks';
import { imgUrl } from '@/lib/client';
import { getPhotos, getPoll, matchUrl, sponsorVisitUrl, vote, type MatchPhoto, type Poll } from '@/lib/engage';
import { shareText } from '@/lib/format';
import { colors, fonts, radius } from '@/lib/theme';
import type { Snapshot, Sponsor } from '@/lib/types';

/** "Who will win?" Open until the match starts; afterwards shows how fans voted. */
export function FanPoll({ snap }: { snap: Snapshot }) {
  const m = snap.match;
  const [poll, setPoll] = useState<Poll | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    getPoll(m.id).then((p) => live && setPoll(p)).catch(() => {});
    return () => { live = false; };
  }, [m.id, m.status]);

  if (!poll || !m.team_a || !m.team_b || (!poll.open && !poll.total)) return null;
  const showResults = !poll.open || poll.my_vote != null;
  const pick = (teamId: number) => {
    setBusy(true);
    setError(null);
    vote(m.id, teamId).then(setPoll).catch((e) => setError(e.message)).finally(() => setBusy(false));
  };

  return (
    <Card style={{ gap: 10 }}>
      <View style={styles.head}>
        <Ionicons name="podium-outline" size={18} color={colors.navy900} />
        <Text style={styles.title}>{poll.open ? 'Who will win?' : 'Fans predicted'}</Text>
        <Text style={styles.count}>{poll.total} vote{poll.total === 1 ? '' : 's'}</Text>
      </View>
      {[m.team_a, m.team_b].map((t) => {
        const r = poll.teams.find((x) => x.team_id === t.id) || { votes: 0, percent: 0 };
        const mine = poll.my_vote === t.id;
        return (
          <Pressable
            key={t.id}
            disabled={!poll.open || busy}
            onPress={() => pick(t.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: mine }}
            style={[styles.option, mine && styles.optionMine]}>
            {showResults && <View style={[styles.bar, { width: `${r.percent}%` }, mine && styles.barMine]} />}
            <TeamLogo team={t} size={26} />
            <Text style={styles.team} numberOfLines={1}>{t.name}</Text>
            {mine && <Ionicons name="checkmark-circle" size={18} color={colors.navy700} />}
            {showResults && <Text style={styles.pct}>{r.percent}%</Text>}
          </Pressable>
        );
      })}
      <Text style={styles.note}>
        {error || (poll.open
          ? poll.my_vote != null ? 'You can change your pick until the match starts.' : 'Tap a team to vote. Voting closes when the match starts.'
          : 'Voting closed when the match started.')}
      </Text>
    </Card>
  );
}

/** Share the score with a link to the match page; WhatsApp shows a preview of the link. */
export function WhatsAppShare({ snap }: { snap: Snapshot }) {
  const share = () => {
    const text = `${shareText({ ...snap.match, innings: snap.innings } as any)}\n${matchUrl(snap.match.id)}`;
    const encoded = encodeURIComponent(text);
    Linking.openURL(`whatsapp://send?text=${encoded}`).catch(() => Linking.openURL(`https://wa.me/?text=${encoded}`).catch(() => {}));
  };
  return (
    <Pressable onPress={share} style={({ pressed }) => [styles.wa, pressed && { opacity: 0.85 }]} accessibilityRole="button">
      <Ionicons name="logo-whatsapp" size={20} color={colors.white} />
      <Text style={styles.waText}>Share on WhatsApp</Text>
    </Pressable>
  );
}

/** Photos the admins uploaded for this match; tap one to view it full screen. */
export function MatchPhotos({ matchId }: { matchId: number }) {
  const [photos, setPhotos] = useState<MatchPhoto[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const { width } = useWindowDimensions();

  useEffect(() => {
    let live = true;
    getPhotos(matchId).then((p) => live && setPhotos(p || [])).catch(() => {});
    return () => { live = false; };
  }, [matchId]);

  if (!photos.length) return null;
  const size = (width - 32 - 28 - 16) / 3;
  return (
    <Card style={{ gap: 10 }}>
      <View style={styles.head}>
        <Ionicons name="images-outline" size={18} color={colors.navy900} />
        <Text style={styles.title}>Match photos</Text>
        <Text style={styles.count}>{photos.length}</Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {photos.map((p, i) => (
          <Pressable key={p.id} onPress={() => setOpen(i)} accessibilityLabel={p.caption || `Photo ${i + 1}`}>
            <Image source={{ uri: imgUrl(p.url) || undefined }} style={{ width: size, height: size, borderRadius: radius.sm, backgroundColor: colors.grey100 }} contentFit="cover" />
          </Pressable>
        ))}
      </View>
      <Modal visible={open != null} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        <View style={styles.viewer}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            contentOffset={{ x: (open ?? 0) * width, y: 0 }}
            onMomentumScrollEnd={(e) => setOpen(Math.round(e.nativeEvent.contentOffset.x / width))}>
            {photos.map((p) => (
              <View key={p.id} style={{ width, justifyContent: 'center', alignItems: 'center', padding: 12 }}>
                <Image source={{ uri: imgUrl(p.url) || undefined }} style={{ width: width - 24, height: '80%' }} contentFit="contain" />
                <Text style={styles.caption}>{p.caption || ''}</Text>
              </View>
            ))}
          </ScrollView>
          <Text style={styles.pager}>{(open ?? 0) + 1} / {photos.length}</Text>
          <Pressable onPress={() => setOpen(null)} style={styles.close} hitSlop={12} accessibilityLabel="Close">
            <Ionicons name="close" size={30} color={colors.white} />
          </Pressable>
        </View>
      </Modal>
    </Card>
  );
}

/** Sponsors on the match and live screens. Taps are counted for the sponsor's report. */
export function SponsorStrip({ title = 'Supported by our sponsors' }: { title?: string }) {
  const { data, loading } = useApi<Sponsor[]>('/sponsors', undefined, ['sponsors']);
  if (loading && !data) return <ActivityIndicator color={colors.grey500} />;
  if (!data?.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.spTitle}>{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {data.map((s) => (
          <Pressable
            key={s.id}
            disabled={!s.website}
            onPress={() => Linking.openURL(sponsorVisitUrl(s.id)).catch(() => {})}
            style={styles.sp}>
            <SponsorLogo sponsor={s} size={36} />
            <Text style={styles.spName} numberOfLines={1}>{s.name}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.navy900 },
  count: { fontFamily: fonts.text, fontSize: 12, color: colors.muted },
  option: {
    flexDirection: 'row', alignItems: 'center', gap: 10, overflow: 'hidden',
    borderWidth: 2, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10,
  },
  optionMine: { borderColor: colors.navy700 },
  bar: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: 'rgba(127,127,127,0.12)' },
  barMine: { backgroundColor: 'rgba(22,112,22,0.16)' },
  team: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  pct: { fontFamily: fonts.bold, fontSize: 15, color: colors.navy900 },
  note: { fontFamily: fonts.text, fontSize: 12, color: colors.muted },
  wa: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#25D366', borderRadius: 999, paddingVertical: 11,
  },
  waText: { fontFamily: fonts.bold, fontSize: 15, color: colors.white },
  viewer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.94)' },
  caption: { fontFamily: fonts.text, fontSize: 14, color: colors.white, marginTop: 10, textAlign: 'center' },
  pager: { position: 'absolute', bottom: 40, alignSelf: 'center', fontFamily: fonts.medium, color: colors.grey300 },
  close: { position: 'absolute', top: 44, right: 18 },
  spTitle: { fontFamily: fonts.semibold, fontSize: 12, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.8 },
  sp: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.white, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 8, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  spName: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text, maxWidth: 160 },
});
