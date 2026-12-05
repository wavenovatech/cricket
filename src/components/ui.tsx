// Small building blocks: buttons, cards, inputs, segmented control, badges.
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import {
  ActivityIndicator, Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { colors, fonts, radius, shadow } from '@/lib/theme';

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

type ButtonProps = {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'navy';
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
};

export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, style, small }: ButtonProps) {
  const bg = {
    primary: colors.green600,
    secondary: colors.white,
    ghost: 'transparent',
    danger: colors.red600,
    navy: colors.navy800,
  }[variant];
  const fg = variant === 'secondary' || variant === 'ghost' ? colors.navy900 : colors.white;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.btn,
        small && styles.btnSmall,
        { backgroundColor: bg },
        variant === 'secondary' && { borderWidth: 1, borderColor: colors.border },
        (disabled || loading) && { opacity: 0.5 },
        pressed && { opacity: 0.8 },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={small ? 16 : 18} color={fg} />}
          <Text style={[styles.btnText, small && { fontSize: 13 }, { color: fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

type FieldProps = TextInputProps & { label?: string; error?: string | null; hint?: string };

export function Field({ label, error, hint, style, ...props }: FieldProps) {
  return (
    <View style={{ gap: 6 }}>
      {!!label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        placeholderTextColor={colors.grey500}
        {...props}
        style={[styles.input, !!error && { borderColor: colors.red600 }, props.multiline && { minHeight: 90, textAlignVertical: 'top' }, style]}
      />
      {!!error && <Text style={styles.error}>{error}</Text>}
      {!error && !!hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

/** Horizontal pill selector. */
export function Segmented<T extends string | number>({
  options, value, onChange, dark, scroll,
}: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; dark?: boolean; scroll?: boolean }) {
  const body = options.map((o) => {
    const active = o.value === value;
    return (
      <Pressable
        key={String(o.value)}
        onPress={() => onChange(o.value)}
        style={[
          styles.seg,
          scroll ? null : { flex: 1 },
          dark ? styles.segDark : null,
          active && (dark ? styles.segDarkActive : styles.segActive),
        ]}>
        <Text style={[styles.segText, dark && { color: colors.grey300 }, active && { color: dark ? colors.navy900 : colors.white }]} numberOfLines={1}>
          {o.label}
        </Text>
      </Pressable>
    );
  });
  if (scroll) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        {body}
      </ScrollView>
    );
  }
  return <View style={[styles.segWrap, dark && { backgroundColor: 'rgba(255,255,255,0.08)' }]}>{body}</View>;
}

/** Choice chips for forms. */
export function Chips<T extends string | number>({
  options, value, onChange,
}: { options: { value: T; label: string }[]; value: T | null | undefined; onChange: (v: T) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable key={String(o.value)} onPress={() => onChange(o.value)} style={[styles.chip, active && styles.chipActive]}>
            <Text style={[styles.chipText, active && { color: colors.white }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Badge({ text, tone = 'grey', style }: { text: string; tone?: 'grey' | 'green' | 'red' | 'amber' | 'navy' | 'gold'; style?: StyleProp<ViewStyle> }) {
  const map = {
    grey: [colors.grey100, colors.grey700],
    green: [colors.green100, colors.green700],
    red: [colors.red50, colors.red600],
    amber: [colors.amber50, '#b54708'],
    navy: [colors.navy800, colors.white],
    gold: ['#fbf1d6', '#8a6a12'],
  }[tone];
  return (
    <View style={[styles.badge, { backgroundColor: map[0] }, style]}>
      <Text style={[styles.badgeText, { color: map[1] }]}>{text}</Text>
    </View>
  );
}

/** Pulsing red LIVE marker. */
export function LiveBadge({ label = 'LIVE' }: { label?: string }) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.3, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <View style={styles.live}>
      <Animated.View style={[styles.liveDot, { opacity: pulse }]} />
      <Text style={styles.liveText}>{label}</Text>
    </View>
  );
}

export function Display({ children, style, numberOfLines }: { children: React.ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  return <Text style={[styles.display, style]} numberOfLines={numberOfLines}>{children}</Text>;
}

export function Row({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>{children}</View>;
}

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />;
}

/** Labelled value pair used in info lists. */
export function InfoRow({ icon, label, value }: { icon?: keyof typeof Ionicons.glyphMap; label: string; value?: React.ReactNode }) {
  return (
    <View style={styles.infoRow}>
      {icon && <Ionicons name={icon} size={18} color={colors.green600} style={{ marginTop: 1 }} />}
      <View style={{ flex: 1 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        {typeof value === 'string' || typeof value === 'number' ? <Text style={styles.infoValue}>{value}</Text> : value}
      </View>
    </View>
  );
}

export const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, ...shadow },
  btn: { minHeight: 48, borderRadius: radius.md, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  btnSmall: { minHeight: 36, paddingHorizontal: 12 },
  btnText: { fontFamily: fonts.semibold, fontSize: 15 },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: colors.grey700 },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.white,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: fonts.text, color: colors.text,
  },
  error: { color: colors.red600, fontSize: 12, fontFamily: fonts.medium },
  hint: { color: colors.muted, fontSize: 12, fontFamily: fonts.text },
  segWrap: { flexDirection: 'row', backgroundColor: colors.grey100, borderRadius: 999, padding: 4, gap: 4 },
  seg: { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 999, alignItems: 'center' },
  segActive: { backgroundColor: colors.navy900 },
  segDark: { backgroundColor: 'rgba(255,255,255,0.08)' },
  segDarkActive: { backgroundColor: colors.white },
  segText: { fontFamily: fonts.semibold, fontSize: 12.5, color: colors.grey700 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  chipActive: { backgroundColor: colors.green600, borderColor: colors.green600 },
  chipText: { fontFamily: fonts.medium, fontSize: 13, color: colors.grey700 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, alignSelf: 'flex-start' },
  badgeText: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.3 },
  live: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.live, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.white },
  liveText: { color: colors.white, fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.8 },
  display: { fontFamily: fonts.display, fontSize: 22, color: colors.text, textTransform: 'uppercase', letterSpacing: 0.3 },
  infoRow: { flexDirection: 'row', gap: 12, paddingVertical: 10 },
  infoLabel: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  infoValue: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text, marginTop: 2 },
});
