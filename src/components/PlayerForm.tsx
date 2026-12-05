// Player input form (create team, add player, edit player profile).
import { StyleSheet, Text, View } from 'react-native';
import { PLAYER_ROLE, TSHIRT_SIZES } from '@/lib/format';
import { colors, fonts } from '@/lib/theme';
import { ImagePickerField } from './ImagePickerField';
import { Chips, Field } from './ui';

export type PlayerInput = {
  full_name: string;
  photo_url: string | null;
  mobile: string;
  jersey_number: string;
  tshirt_size: string | null;
  age: string;
  batting_style: string | null;
  bowling_style: string | null;
  role: string;
};

export const emptyPlayer = (): PlayerInput => ({
  full_name: '', photo_url: null, mobile: '', jersey_number: '', tshirt_size: null, age: '', batting_style: null, bowling_style: null, role: 'batter',
});

export const playerFromApi = (p: any): PlayerInput => ({
  full_name: p.full_name || '',
  photo_url: p.photo_url || null,
  mobile: p.mobile || '',
  jersey_number: p.jersey_number != null ? String(p.jersey_number) : '',
  tshirt_size: p.tshirt_size || null,
  age: p.age != null ? String(p.age) : '',
  batting_style: p.batting_style || null,
  bowling_style: p.bowling_style || null,
  role: p.role || 'batter',
});

/** Body for the API: numbers parsed, blanks as null. */
export function playerToApi(p: PlayerInput) {
  const num = (s: string) => (s.trim() === '' ? null : Number(s));
  return {
    full_name: p.full_name.trim(),
    photo_url: p.photo_url || null,
    mobile: p.mobile.trim() || null,
    jersey_number: num(p.jersey_number),
    tshirt_size: p.tshirt_size || null,
    age: num(p.age),
    batting_style: p.batting_style || null,
    bowling_style: p.bowling_style || null,
    role: p.role,
  };
}

export function validatePlayer(p: PlayerInput): Record<string, string> {
  const e: Record<string, string> = {};
  if (p.full_name.trim().length < 2) e.full_name = 'Enter the player name';
  if (p.mobile.trim() && !/^\+?\d[\d\s-]{7,15}$/.test(p.mobile.trim())) e.mobile = 'Enter a valid mobile number';
  if (p.jersey_number && !/^\d{1,3}$/.test(p.jersey_number)) e.jersey_number = '0 to 999';
  if (p.age && (!/^\d{1,2}$/.test(p.age) || Number(p.age) < 5)) e.age = '5 to 90';
  return e;
}

const BATTING = ['Right-hand bat', 'Left-hand bat'];
const BOWLING = [
  'Right-arm fast', 'Right-arm medium', 'Right-arm off spin', 'Right-arm leg spin',
  'Left-arm fast', 'Left-arm medium', 'Left-arm orthodox', 'Left-arm chinaman',
];

export function PlayerForm({ value, onChange, errors = {} }: { value: PlayerInput; onChange: (p: PlayerInput) => void; errors?: Record<string, string> }) {
  const set = <K extends keyof PlayerInput>(k: K, v: PlayerInput[K]) => onChange({ ...value, [k]: v });
  return (
    <View style={{ gap: 14 }}>
      <ImagePickerField value={value.photo_url} onChange={(u) => set('photo_url', u)} folder="players" name={value.full_name} label="Player photo" size={76} />
      <Field label="Full name *" value={value.full_name} onChangeText={(t) => set('full_name', t)} placeholder="e.g. Aarav Shah" error={errors.full_name} autoCapitalize="words" />
      <Field
        label="Mobile"
        value={value.mobile}
        onChangeText={(t) => set('mobile', t)}
        placeholder="+91 98xxxxxxxx"
        keyboardType="phone-pad"
        error={errors.mobile}
        hint="Identifies the player; a number can be registered only once."
      />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Field label="T-shirt no." value={value.jersey_number} onChangeText={(t) => set('jersey_number', t.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={3} error={errors.jersey_number} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Age" value={value.age} onChangeText={(t) => set('age', t.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={2} error={errors.age} />
        </View>
      </View>
      <View style={{ gap: 8 }}>
        <Text style={styles.label}>T-shirt size</Text>
        <Chips options={TSHIRT_SIZES.map((s) => ({ value: s, label: s }))} value={value.tshirt_size} onChange={(v) => set('tshirt_size', v === value.tshirt_size ? null : v)} />
      </View>
      <View style={{ gap: 8 }}>
        <Text style={styles.label}>Role *</Text>
        <Chips options={Object.entries(PLAYER_ROLE).map(([v, l]) => ({ value: v, label: l }))} value={value.role} onChange={(v) => set('role', v)} />
      </View>
      <View style={{ gap: 8 }}>
        <Text style={styles.label}>Batting style</Text>
        <Chips options={BATTING.map((b) => ({ value: b, label: b }))} value={value.batting_style} onChange={(v) => set('batting_style', v === value.batting_style ? null : v)} />
      </View>
      <View style={{ gap: 8 }}>
        <Text style={styles.label}>Bowling style</Text>
        <Chips options={BOWLING.map((b) => ({ value: b, label: b }))} value={value.bowling_style} onChange={(v) => set('bowling_style', v === value.bowling_style ? null : v)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: fonts.semibold, fontSize: 13, color: colors.grey700 },
});
