// Score tab: only shown to scorers and admins.
import { View } from 'react-native';
import { ScoringList } from '@/components/ScoringList';
import { TabHeader } from '@/components/TabHeader';
import { colors } from '@/lib/theme';

export default function ScoreTab() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TabHeader title="Score" subtitle="Start matches and update scores ball by ball" />
      <ScoringList />
    </View>
  );
}
