import type { Room, RoomDay, RoomDetail, RoomEvents, RoomType } from './types';

/**
 * Adresse de l'API. Sur un téléphone réel, "localhost" désigne le téléphone :
 * il faut mettre l'adresse IP de l'ordinateur, par exemple dans un fichier .env :
 *   EXPO_PUBLIC_API_URL=http://192.168.1.20:3000
 */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function get<T>(path: string, fetchImpl: typeof fetch = fetch): Promise<T> {
  const res = await fetchImpl(`${API_URL}${path}`);
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new ApiError(body.error ?? `Erreur HTTP ${res.status}`, res.status);
  }
  return (await res.json()) as T;
}

export function buildQuery(params: Record<string, string | number | undefined>): string {
  const entries = Object.entries(params).filter(
    (entry): entry is [string, string | number] => entry[1] !== undefined && entry[1] !== '',
  );
  if (entries.length === 0) return '';
  return '?' + entries.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
}

export const api = {
  rooms: (filters: { type?: RoomType; q?: string } = {}) =>
    get<Room[]>(`/api/rooms${buildQuery(filters)}`),
  room: (id: number) => get<RoomDetail>(`/api/rooms/${id}`),
  roomDays: (id: number) => get<RoomDay[]>(`/api/rooms/${id}/days`),
  roomEvents: (id: number, day?: string) =>
    get<RoomEvents>(`/api/rooms/${id}/events${buildQuery({ day })}`),
};
