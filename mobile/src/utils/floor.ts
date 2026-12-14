/**
 * Conversion des coordonnées du plan de la salle (mètres, 20 x 12, origine dans un coin)
 * vers la scène 3D (Three.js), centrée en (0, 0, 0), avec 1 unité = 2,5 m.
 */
export const ROOM_LENGTH = 20;
export const ROOM_WIDTH = 12;
export const SCALE = 0.4;

const round3 = (n: number) => Math.round(n * 1000) / 1000;

export function toScene(x: number, y: number): [number, number, number] {
  const sx = (x - ROOM_LENGTH / 2) * SCALE;
  const sz = (y - ROOM_WIDTH / 2) * SCALE;
  return [round3(sx), 0, round3(sz)];
}

/** Centre et taille (en unités de scène) de chaque case de la carte de chaleur. */
export function heatmapCells(grid: number[][]) {
  const rows = grid.length;
  const cols = rows ? grid[0].length : 0;
  const w = round3((ROOM_LENGTH / cols) * SCALE);
  const h = round3((ROOM_WIDTH / rows) * SCALE);
  const cells: { position: [number, number, number]; size: [number, number]; value: number }[] = [];
  grid.forEach((line, r) =>
    line.forEach((value, c) => {
      if (value <= 0) return;
      const [x, , z] = toScene((c + 0.5) * (ROOM_LENGTH / cols), (r + 0.5) * (ROOM_WIDTH / rows));
      cells.push({ position: [x, 0.01, z], size: [w, h], value });
    }),
  );
  return cells;
}

/** Couleur d'une case : du bleu (peu de présence) au rouge (forte présence). */
export function heatColor(value: number): string {
  const v = Math.min(1, Math.max(0, value));
  const r = Math.round(255 * v);
  const b = Math.round(220 * (1 - v) + 60 * v);
  return `rgb(${r}, 80, ${b})`;
}

/** Hauteur d'un marqueur : une alerte (fuite, seuil dépassé) dépasse plus qu'une présence. */
export const markerHeight = (type: string, ok = true) =>
  type === 'leak' || !ok ? 0.9 : type === 'motion' ? 0.25 : 0.5;
