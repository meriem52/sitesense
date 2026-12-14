-- Schéma PostgreSQL de SiteSense
CREATE TABLE IF NOT EXISTS buildings (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rooms (
  id SERIAL PRIMARY KEY,
  building_id INTEGER NOT NULL REFERENCES buildings(id),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('OFFICE', 'MEETING', 'LAB', 'STORAGE')),
  floor INTEGER NOT NULL,
  area_m2 REAL NOT NULL
);

-- Mesures agrégées par salle et par jour (envoyées par les capteurs)
CREATE TABLE IF NOT EXISTS room_daily_stats (
  room_id INTEGER NOT NULL REFERENCES rooms(id),
  day DATE NOT NULL,
  energy_kwh REAL NOT NULL,
  avg_temp_c REAL NOT NULL,
  max_temp_c REAL NOT NULL,
  avg_co2_ppm INTEGER NOT NULL,
  occupancy_hours REAL NOT NULL,
  alerts INTEGER NOT NULL,
  PRIMARY KEY (room_id, day)
);

-- Événements localisés dans la salle (plan normalisé de 20 m x 12 m), utilisés par la vue 3D
CREATE TABLE IF NOT EXISTS room_events (
  id SERIAL PRIMARY KEY,
  room_id INTEGER NOT NULL REFERENCES rooms(id),
  day DATE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('motion', 'temperature', 'co2', 'door', 'leak')),
  hour INTEGER NOT NULL,
  x REAL NOT NULL,
  y REAL NOT NULL,
  ok BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX IF NOT EXISTS idx_events_room ON room_events(room_id);
CREATE INDEX IF NOT EXISTS idx_stats_room ON room_daily_stats(room_id);
