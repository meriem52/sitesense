/**
 * Calculs d'indicateurs (fonctions pures, faciles à tester).
 */

const round = (value, decimals = 1) => {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
};

// Seuils de confort courants pour un bureau
const CO2_LIMIT_PPM = 1000;
const TEMP_MIN_C = 19;
const TEMP_MAX_C = 26;

/** Une journée est confortable si le CO2 moyen et la température restent dans les seuils. */
function isComfortable(day) {
  return (
    Number(day.avg_co2_ppm) <= CO2_LIMIT_PPM &&
    Number(day.avg_temp_c) >= TEMP_MIN_C &&
    Number(day.max_temp_c) <= TEMP_MAX_C
  );
}

/** Pourcentage, 0 si le total est nul. */
function percent(part, total) {
  if (!total) return 0;
  return round((part / total) * 100, 1);
}

/** Résumé d'une salle à partir des lignes room_daily_stats. */
function roomSummary(rows, areaM2) {
  const total = (key) => rows.reduce((sum, r) => sum + Number(r[key] || 0), 0);
  const days = rows.length;
  const energy = total('energy_kwh');

  return {
    days,
    energyKwh: round(energy, 1),
    avgEnergyKwhPerDay: days ? round(energy / days, 1) : 0,
    energyKwhPerM2: areaM2 ? round(energy / areaM2, 2) : 0,
    avgTempC: days ? round(total('avg_temp_c') / days, 1) : 0,
    maxTempC: rows.reduce((max, r) => Math.max(max, Number(r.max_temp_c)), 0),
    avgCo2Ppm: days ? Math.round(total('avg_co2_ppm') / days) : 0,
    occupancyHours: round(total('occupancy_hours'), 1),
    alerts: total('alerts'),
    comfortRate: percent(rows.filter(isComfortable).length, days),
  };
}

/**
 * Carte de chaleur : découpe le plan (20 x 12 m) en une grille cols x rows
 * et compte les événements par case. Renvoie des valeurs normalisées entre 0 et 1.
 */
function heatmap(events, cols = 5, rows = 3, length = 20, width = 12) {
  const grid = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (const e of events) {
    const c = Math.min(cols - 1, Math.max(0, Math.floor((e.x / length) * cols)));
    const r = Math.min(rows - 1, Math.max(0, Math.floor((e.y / width) * rows)));
    grid[r][c] += 1;
  }
  const max = Math.max(0, ...grid.flat());
  return grid.map((line) => line.map((n) => (max ? round(n / max, 2) : 0)));
}

module.exports = { round, percent, isComfortable, roomSummary, heatmap, CO2_LIMIT_PPM };
