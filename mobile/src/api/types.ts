export type RoomType = 'OFFICE' | 'MEETING' | 'LAB' | 'STORAGE';
export type EventType = 'motion' | 'temperature' | 'co2' | 'door' | 'leak';

export interface Room {
  id: number;
  name: string;
  type: RoomType;
  floor: number;
  areaM2: number;
  building: string;
  city?: string;
}

export interface RoomSummary {
  days: number;
  energyKwh: number;
  avgEnergyKwhPerDay: number;
  energyKwhPerM2: number;
  avgTempC: number;
  maxTempC: number;
  avgCo2Ppm: number;
  occupancyHours: number;
  alerts: number;
  comfortRate: number;
}

export interface RoomDetail extends Room {
  summary: RoomSummary;
}

export interface RoomDay {
  day: string;
  energyKwh: number;
  avgTempC: number;
  maxTempC: number;
  avgCo2Ppm: number;
  occupancyHours: number;
  alerts: number;
  comfortable: boolean;
}

export interface RoomEvent {
  id: number;
  day: string;
  type: EventType;
  hour: number;
  x: number;
  y: number;
  ok: boolean;
}

export interface RoomEvents {
  events: RoomEvent[];
  heatmap: number[][];
}
