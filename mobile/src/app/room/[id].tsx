import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api } from '../../api/client';
import StatCard from '../../components/StatCard';
import Status from '../../components/Status';
import { useApi } from '../../hooks/useApi';
import { colors } from '../../theme';
import { co2Level, floorLabel, formatDate, ROOM_TYPE_LABELS } from '../../utils/format';

export default function RoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const roomId = Number(id);
  const { data, loading, error, reload } = useApi(
    () => Promise.all([api.room(roomId), api.roomDays(roomId)]),
    [roomId],
  );

  if (loading || error || !data) return <Status loading={loading} error={error} onRetry={reload} />;
  const [room, days] = data;
  const s = room.summary;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
      <Stack.Screen options={{ title: room.name }} />
      <Text style={styles.name}>{room.name}</Text>
      <Text style={styles.meta}>
        {ROOM_TYPE_LABELS[room.type]} · {room.building} · {floorLabel(room.floor)} · {room.areaM2} m²
      </Text>

      <Text style={styles.section}>{s.days} derniers jours</Text>
      <View style={styles.grid}>
        <StatCard label="Énergie / jour" value={s.avgEnergyKwhPerDay} unit="kWh" />
        <StatCard label="Énergie / m²" value={s.energyKwhPerM2} unit="kWh" />
        <StatCard label="Confort" value={s.comfortRate} unit="%" />
        <StatCard label="Temp. moyenne" value={s.avgTempC} unit="°C" />
        <StatCard label={`CO2 (${co2Level(s.avgCo2Ppm)})`} value={s.avgCo2Ppm} unit="ppm" />
        <StatCard label="Alertes" value={s.alerts} />
      </View>

      <Pressable style={styles.button} onPress={() => router.push(`/plan/${room.id}`)} accessibilityRole="button">
        <Text style={styles.buttonText}>Voir la salle en 3D</Text>
      </Pressable>

      <Text style={styles.section}>Jour par jour</Text>
      {days.map((d) => (
        <View key={d.day} style={styles.day}>
          <View style={{ flex: 1 }}>
            <Text style={styles.dayTitle}>{formatDate(d.day)}</Text>
            <Text style={styles.meta}>
              {d.energyKwh} kWh · {d.avgTempC} °C · {d.avgCo2Ppm} ppm · {d.occupancyHours} h occupée
            </Text>
          </View>
          <Text style={[styles.badge, { color: d.comfortable ? colors.good : colors.danger }]}>
            {d.comfortable ? 'OK' : `${d.alerts} alerte${d.alerts > 1 ? 's' : ''}`}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  name: { color: colors.text, fontSize: 26, fontWeight: '800' },
  meta: { color: colors.muted, fontSize: 13, marginTop: 4 },
  section: { color: colors.text, fontSize: 18, fontWeight: '700', marginTop: 24, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: { marginTop: 20, backgroundColor: colors.accent, padding: 14, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: colors.background, fontWeight: '800', fontSize: 15 },
  day: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  dayTitle: { color: colors.text, fontWeight: '600' },
  badge: { fontWeight: '700', marginLeft: 8 },
});
