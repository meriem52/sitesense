import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api } from '../../api/client';
import type { EventType } from '../../api/types';
import Room3D from '../../components/Room3D';
import Status from '../../components/Status';
import { useApi } from '../../hooks/useApi';
import { colors } from '../../theme';
import { EVENT_COLORS, EVENT_LABELS, shortDate } from '../../utils/format';

export default function PlanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const roomId = Number(id);
  const [day, setDay] = useState<string | undefined>();

  const days = useApi(() => api.roomDays(roomId), [roomId]);
  const events = useApi(() => api.roomEvents(roomId, day), [roomId, day]);

  const counts = (events.data?.events ?? []).reduce<Partial<Record<EventType, number>>>((acc, e) => {
    acc[e.type] = (acc[e.type] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <View style={styles.container}>
      <ScrollView horizontal style={styles.tabs} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        {[undefined, ...(days.data ?? []).map((d) => d.day)].map((d) => {
          const active = d === day;
          return (
            <Pressable
              key={d ?? 'all'}
              onPress={() => setDay(d)}
              style={[styles.chip, active && styles.chipActive]}
              accessibilityRole="button"
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{d ? shortDate(d) : 'Semaine'}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.plan}>
        {events.loading || events.error || !events.data ? (
          <Status loading={events.loading} error={events.error} onRetry={events.reload} />
        ) : (
          <Room3D events={events.data.events} heatmap={events.data.heatmap} />
        )}
      </View>

      <Text style={styles.hint}>Glissez pour faire tourner la salle · carte de chaleur = présences</Text>
      <View style={styles.legend}>
        {(Object.keys(EVENT_LABELS) as EventType[]).map((t) => (
          <View key={t} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: EVENT_COLORS[t] }]} />
            <Text style={styles.legendText}>
              {EVENT_LABELS[t]} ({counts[t] ?? 0})
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  tabs: { flexGrow: 0, paddingVertical: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.muted, fontSize: 13 },
  chipTextActive: { color: colors.background, fontWeight: '700' },
  plan: { flex: 1 },
  hint: { color: colors.muted, textAlign: 'center', fontSize: 12, marginTop: 8 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, padding: 16 },
  legendItem: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  legendText: { color: colors.text, fontSize: 13 },
});
