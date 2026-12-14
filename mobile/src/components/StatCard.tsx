import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

interface Props {
  label: string;
  value: string | number;
  unit?: string;
}

export default function StatCard({ label, value, unit }: Props) {
  return (
    <View style={styles.card} accessibilityLabel={`${label} : ${value}${unit ? ' ' + unit : ''}`}>
      <Text style={styles.value}>
        {value}
        {unit ? <Text style={styles.unit}> {unit}</Text> : null}
      </Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexBasis: '30%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  value: { color: colors.text, fontSize: 22, fontWeight: '700' },
  unit: { color: colors.muted, fontSize: 13, fontWeight: '400' },
  label: { color: colors.muted, fontSize: 12, marginTop: 4 },
});
