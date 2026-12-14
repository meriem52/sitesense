import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { api } from '../api/client';
import type { RoomType } from '../api/types';
import RoomRow from '../components/RoomRow';
import Status from '../components/Status';
import { useApi } from '../hooks/useApi';
import { colors } from '../theme';
import { ROOM_TYPE_LABELS } from '../utils/format';

const FILTERS: (RoomType | undefined)[] = [undefined, 'OFFICE', 'MEETING', 'LAB', 'STORAGE'];

export default function RoomsScreen() {
  const [type, setType] = useState<RoomType | undefined>();
  const [query, setQuery] = useState('');
  const { data, loading, error, reload } = useApi(
    () => api.rooms({ type, q: query.trim() || undefined }),
    [type, query],
  );

  return (
    <View style={styles.container}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Rechercher une salle"
        placeholderTextColor={colors.muted}
        style={styles.search}
        accessibilityLabel="Rechercher une salle"
      />
      <View style={styles.filters}>
        {FILTERS.map((t) => {
          const active = t === type;
          return (
            <Pressable
              key={t ?? 'ALL'}
              onPress={() => setType(t)}
              style={[styles.chip, active && styles.chipActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {t ? ROOM_TYPE_LABELS[t] : 'Toutes'}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {loading || error ? (
        <Status loading={loading} error={error} onRetry={reload} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(r) => String(r.id)}
          renderItem={({ item }) => <RoomRow room={item} onPress={(r) => router.push(`/room/${r.id}`)} />}
          ListEmptyComponent={<Text style={styles.empty}>Aucune salle trouvée</Text>}
          contentContainerStyle={{ paddingBottom: 24 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  search: {
    margin: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.card,
    color: colors.text,
  },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, marginBottom: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.muted, fontSize: 13 },
  chipTextActive: { color: colors.background, fontWeight: '700' },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 32 },
});
