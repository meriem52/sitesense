/**
 * Données de démonstration (fictives) : 2 bâtiments, 10 salles, 7 jours de mesures.
 * Un générateur pseudo-aléatoire à graine fixe rend les données reproductibles.
 */
function mulberry32(seed) {
  return function rand() {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BUILDINGS = [
  { name: 'Campus Nord', city: 'Lyon' },
  { name: 'Atelier Sud', city: 'Grenoble' },
];

const ROOMS = [
  // index du bâtiment, nom, type, étage, surface
  [0, 'Open space A', 'OFFICE', 1, 180],
  [0, 'Salle Everest', 'MEETING', 1, 40],
  [0, 'Salle Atlas', 'MEETING', 2, 25],
  [0, 'Bureau direction', 'OFFICE', 2, 30],
  [0, 'Local archives', 'STORAGE', 0, 60],
  [1, 'Laboratoire capteurs', 'LAB', 0, 120],
  [1, 'Open space B', 'OFFICE', 1, 150],
  [1, 'Salle Vercors', 'MEETING', 1, 35],
  [1, 'Salle serveurs', 'LAB', 0, 45],
  [1, 'Réserve matériel', 'STORAGE', 0, 80],
];

// Profil de chaque type de salle : énergie (kWh/m²/jour), CO2 moyen, heures d'occupation
const PROFILES = {
  OFFICE: { kwh: [0.12, 0.2], co2: [600, 1050], occ: [6, 10] },
  MEETING: { kwh: [0.1, 0.18], co2: [700, 1400], occ: [2, 7] },
  LAB: { kwh: [0.3, 0.6], co2: [500, 900], occ: [3, 9] },
  STORAGE: { kwh: [0.02, 0.05], co2: [420, 600], occ: [0, 1.5] },
};

const DAYS = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'];

async function seed(pool) {
  const rand = mulberry32(42);
  const between = (a, b) => a + (b - a) * rand();
  const int = (a, b) => Math.floor(between(a, b + 1));

  const buildingIds = [];
  for (const b of BUILDINGS) {
    const { rows } = await pool.query(
      'INSERT INTO buildings (name, city) VALUES ($1, $2) RETURNING id',
      [b.name, b.city],
    );
    buildingIds.push(rows[0].id);
  }

  for (const [bi, name, type, floor, area] of ROOMS) {
    const { rows } = await pool.query(
      `INSERT INTO rooms (building_id, name, type, floor, area_m2)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [buildingIds[bi], name, type, floor, area],
    );
    const roomId = rows[0].id;
    const profile = PROFILES[type];

    for (const day of DAYS) {
      const weekend = new Date(day).getUTCDay() % 6 === 0; // samedi ou dimanche
      const factor = weekend ? 0.35 : 1;
      const co2 = Math.round(weekend ? between(420, 520) : between(...profile.co2));
      const avgTemp = between(19.5, 23.5);
      const maxTemp = avgTemp + between(0.5, type === 'LAB' ? 6 : 3);
      const alerts = (co2 > 1000 ? 1 : 0) + (maxTemp > 26 ? 1 : 0) + (rand() < 0.08 ? 1 : 0);

      await pool.query(
        `INSERT INTO room_daily_stats
         (room_id, day, energy_kwh, avg_temp_c, max_temp_c, avg_co2_ppm, occupancy_hours, alerts)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          roomId,
          day,
          Number((area * between(...profile.kwh) * factor).toFixed(2)),
          Number(avgTemp.toFixed(1)),
          Number(maxTemp.toFixed(1)),
          co2,
          Number((between(...profile.occ) * factor).toFixed(1)),
          alerts,
        ],
      );

      // Événements localisés : présences, porte, relevés de température et de CO2
      const events = [];
      const presence = weekend ? int(0, 2) : type === 'STORAGE' ? int(1, 3) : int(5, 10);
      for (let i = 0; i < presence; i++) events.push(['motion', true]);
      for (let i = 0; i < (weekend ? 1 : 3); i++) events.push(['door', true]);
      events.push(['temperature', maxTemp <= 26]);
      events.push(['co2', co2 <= 1000]);
      if (rand() < 0.05) events.push(['leak', false]);

      for (const [evType, ok] of events) {
        let x;
        let y;
        if (evType === 'door') {
          x = between(0.2, 1.2);
          y = between(5, 7);
        } else if (evType === 'temperature' || evType === 'co2') {
          x = between(8, 12);
          y = between(0.5, 1.5); // capteurs fixés au mur
        } else {
          x = between(2, 19);
          y = between(1.5, 11);
        }
        await pool.query(
          `INSERT INTO room_events (room_id, day, type, hour, x, y, ok)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [roomId, day, evType, int(7, 20), Number(x.toFixed(1)), Number(y.toFixed(1)), ok],
        );
      }
    }
  }
}

module.exports = { seed, DAYS };
