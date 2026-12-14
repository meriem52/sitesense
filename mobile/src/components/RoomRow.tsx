import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Room } from '../api/types';
import { colors } from '../theme';
import { floorLabel, ROOM_TYPE_ICONS, ROOM_TYPE_LABELS } from '../utils/format';

interface Props {
  room: Room;
  onPress: (room: Room) => void;
}

export default function RoomRow({ room, onPress }: Props) {
  return (
    <Pressable
      onPress={() => onPress(room)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`Voir ${room.name}`}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{ROOM_TYPE_ICONS[room.type]}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{room.name}</Text>
        <Text style={styles.meta}>
          {ROOM_TYPE_LABELS[room.type]} · {room.building} · {floorLabel(room.floor)}
        </Text>
      </View>
      <Text style={styles.area}>{room.areaM2} m²</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginHorizontal: 16,
    marginVertical: 4,
    backgroundColor: colors.card,
    borderRadius: 12,
  },
  pressed: { opacity: 0.7 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.background, fontWeight: '700' },
  info: { flex: 1, marginLeft: 12 },
  name: { color: colors.text, fontSize: 16, fontWeight: '600' },
  meta: { color: colors.muted, fontSize: 13, marginTop: 2 },
  area: { color: colors.muted, fontSize: 14, fontWeight: '700' },
});
