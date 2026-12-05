// One delivery as a coloured chip: 4 blue, 6 purple, wicket red, extras amber.
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/lib/theme';

const isExtra = (label: string) => /wd|nb|b|lb/.test(label);
const isWicket = (label: string) => label.includes('W');

export function BallChip({ label, size = 30, dark }: { label: string; size?: number; dark?: boolean }) {
  let bg: string = colors.white;
  let fg: string = colors.navy900;
  let border: string = colors.grey300;
  if (isWicket(label)) [bg, fg, border] = [colors.wicket, colors.white, colors.wicket];
  else if (isExtra(label)) [bg, fg, border] = [colors.amber50, '#b54708', colors.amber500];
  else if (label === '6') [bg, fg, border] = [colors.six, colors.white, colors.six];
  else if (label === '4') [bg, fg, border] = [colors.four, colors.white, colors.four];
  else if (dark) [bg, fg, border] = ['rgba(255,255,255,0.1)', colors.white, 'rgba(255,255,255,0.25)'];
  else if (label === '0') [bg, fg, border] = [colors.grey100, colors.grey600, colors.grey200];
  return (
    <View style={[styles.chip, { minWidth: size, height: size, borderRadius: size / 2, backgroundColor: bg, borderColor: border }]}>
      <Text style={[styles.text, { color: fg, fontSize: label.length > 2 ? 10 : 13 }]}>{label === '0' ? '•' : label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, paddingHorizontal: 4 },
  text: { fontFamily: fonts.bold },
});
