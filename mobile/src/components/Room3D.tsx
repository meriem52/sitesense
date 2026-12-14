import { Canvas, useFrame } from '@react-three/fiber/native';
import { useMemo, useRef } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import type { Group } from 'three';
import type { RoomEvent } from '../api/types';
import { EVENT_COLORS } from '../utils/format';
import { heatColor, heatmapCells, markerHeight, ROOM_LENGTH, ROOM_WIDTH, SCALE, toScene } from '../utils/floor';

const L = ROOM_LENGTH * SCALE;
const W = ROOM_WIDTH * SCALE;
const WALL_H = 1.1;
const WALL_T = 0.08;

/** Un mur : une boîte fine et semi-transparente pour voir l'intérieur. */
function Wall({ x, z, w, d }: { x: number; z: number; w: number; d: number }) {
  return (
    <mesh position={[x, WALL_H / 2, z]}>
      <boxGeometry args={[w, WALL_H, d]} />
      <meshStandardMaterial color="#B0BEC5" transparent opacity={0.35} />
    </mesh>
  );
}

/** Un bureau ou une table : plateau posé sur le sol. */
function Desk({ x, y, w, d }: { x: number; y: number; w: number; d: number }) {
  const [sx, , sz] = toScene(x, y);
  return (
    <mesh position={[sx, 0.3, sz]}>
      <boxGeometry args={[w * SCALE, 0.06, d * SCALE]} />
      <meshStandardMaterial color="#8D6E63" />
    </mesh>
  );
}

function RoomShell() {
  const doorGap = 2 * SCALE; // porte de 2 m sur le mur de gauche, centrée
  const sideWall = (W - doorGap) / 2;
  return (
    <group>
      {/* Sol */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[L, W]} />
        <meshStandardMaterial color="#37474F" />
      </mesh>
      {/* Murs (le mur de gauche est coupé par la porte) */}
      <Wall x={0} z={-W / 2} w={L} d={WALL_T} />
      <Wall x={0} z={W / 2} w={L} d={WALL_T} />
      <Wall x={L / 2} z={0} w={WALL_T} d={W} />
      <Wall x={-L / 2} z={-(doorGap / 2 + sideWall / 2)} w={WALL_T} d={sideWall} />
      <Wall x={-L / 2} z={doorGap / 2 + sideWall / 2} w={WALL_T} d={sideWall} />
      {/* Mobilier */}
      <Desk x={6} y={4} w={4} d={1.6} />
      <Desk x={6} y={8} w={4} d={1.6} />
      <Desk x={14} y={4} w={4} d={1.6} />
      <Desk x={14} y={8} w={4} d={1.6} />
    </group>
  );
}

function Heatmap({ grid }: { grid: number[][] }) {
  const cells = useMemo(() => heatmapCells(grid), [grid]);
  return (
    <group>
      {cells.map((c, i) => (
        <mesh key={i} position={c.position} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={c.size} />
          <meshBasicMaterial color={heatColor(c.value)} transparent opacity={0.15 + 0.45 * c.value} />
        </mesh>
      ))}
    </group>
  );
}

function EventMarkers({ events }: { events: RoomEvent[] }) {
  return (
    <group>
      {events.map((e) => {
        const [x, , z] = toScene(e.x, e.y);
        const h = markerHeight(e.type, e.ok);
        return (
          <group key={e.id} position={[x, 0, z]}>
            <mesh position={[0, h / 2, 0]}>
              <cylinderGeometry args={[0.02, 0.02, h, 6]} />
              <meshBasicMaterial color={EVENT_COLORS[e.type]} />
            </mesh>
            <mesh position={[0, h, 0]}>
              <sphereGeometry args={[e.ok ? 0.07 : 0.12, 12, 12]} />
              <meshStandardMaterial color={EVENT_COLORS[e.type]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

interface Props {
  events: RoomEvent[];
  heatmap: number[][];
}

/** Fait tourner la scène doucement, sauf quand l'utilisateur la manipule. */
function Scene({ events, heatmap, rotation }: Props & { rotation: { current: number; dragging: boolean } }) {
  const group = useRef<Group>(null);
  useFrame((_, delta) => {
    if (!rotation.dragging) rotation.current += delta * 0.15;
    if (group.current) group.current.rotation.y = rotation.current;
  });
  return (
    <group ref={group}>
      <RoomShell />
      <Heatmap grid={heatmap} />
      <EventMarkers events={events} />
    </group>
  );
}

export default function Room3D({ events, heatmap }: Props) {
  // État de rotation partagé entre le geste (PanResponder) et la boucle de rendu
  const rotation = useRef({ current: 0, dragging: false, start: 0 }).current;

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          rotation.dragging = true;
          rotation.start = rotation.current;
        },
        onPanResponderMove: (_, g) => {
          rotation.current = rotation.start + g.dx * 0.01;
        },
        onPanResponderRelease: () => {
          rotation.dragging = false;
        },
      }),
    [rotation],
  );

  return (
    <View style={styles.container} {...pan.panHandlers}>
      <Canvas camera={{ position: [0, 6, 8], fov: 50 }}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[5, 10, 5]} intensity={1.2} />
        <Scene events={events} heatmap={heatmap} rotation={rotation} />
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0E1A24' },
});
