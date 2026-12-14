import type { EventType, RoomType } from '../api/types';

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  OFFICE: 'Bureau',
  MEETING: 'Réunion',
  LAB: 'Laboratoire',
  STORAGE: 'Stockage',
};

export const ROOM_TYPE_ICONS: Record<RoomType, string> = {
  OFFICE: 'BU',
  MEETING: 'RE',
  LAB: 'LA',
  STORAGE: 'ST',
};

export const EVENT_LABELS: Record<EventType, string> = {
  motion: 'Présence',
  door: 'Porte',
  temperature: 'Température',
  co2: 'CO2',
  leak: 'Fuite',
};

export const EVENT_COLORS: Record<EventType, string> = {
  motion: '#4FC3F7',
  door: '#E0E0E0',
  temperature: '#FFB300',
  co2: '#B388FF',
  leak: '#FF5252',
};

/** "2026-10-05" -> "05/10/2026" */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

/** "2026-10-05" -> "05/10" (pour les petits boutons) */
export const shortDate = (iso: string) => formatDate(iso).slice(0, 5);

export const floorLabel = (floor: number) => (floor === 0 ? 'Rez-de-chaussée' : `Étage ${floor}`);

/** Niveau de CO2 lisible pour un non-spécialiste. */
export function co2Level(ppm: number): 'Bon' | 'Moyen' | 'Mauvais' {
  if (ppm <= 800) return 'Bon';
  if (ppm <= 1000) return 'Moyen';
  return 'Mauvais';
}
