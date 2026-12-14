const { percent, roomSummary, heatmap, round, isComfortable } = require('../src/stats');

describe('percent', () => {
  it('calcule un pourcentage arrondi', () => {
    expect(percent(33, 40)).toBe(82.5);
  });
  it('renvoie 0 si le total est nul', () => {
    expect(percent(0, 0)).toBe(0);
  });
});

describe('isComfortable', () => {
  it('accepte une journée dans les seuils', () => {
    expect(isComfortable({ avg_co2_ppm: 800, avg_temp_c: 21, max_temp_c: 23 })).toBe(true);
  });
  it('refuse un CO2 trop élevé ou une surchauffe', () => {
    expect(isComfortable({ avg_co2_ppm: 1200, avg_temp_c: 21, max_temp_c: 23 })).toBe(false);
    expect(isComfortable({ avg_co2_ppm: 800, avg_temp_c: 21, max_temp_c: 28 })).toBe(false);
  });
});

describe('roomSummary', () => {
  const rows = [
    { energy_kwh: 30, avg_temp_c: 21, max_temp_c: 23, avg_co2_ppm: 800, occupancy_hours: 8, alerts: 0 },
    { energy_kwh: 20, avg_temp_c: 22, max_temp_c: 27, avg_co2_ppm: 1100, occupancy_hours: 6, alerts: 2 },
  ];

  it('agrège les journées', () => {
    const s = roomSummary(rows, 100);
    expect(s).toMatchObject({ days: 2, energyKwh: 50, avgEnergyKwhPerDay: 25, energyKwhPerM2: 0.5 });
    expect(s.avgTempC).toBe(21.5);
    expect(s.maxTempC).toBe(27);
    expect(s.avgCo2Ppm).toBe(950);
    expect(s.occupancyHours).toBe(14);
    expect(s.alerts).toBe(2);
    expect(s.comfortRate).toBe(50);
  });

  it('gère une salle sans mesure', () => {
    const s = roomSummary([], 0);
    expect(s.days).toBe(0);
    expect(s.comfortRate).toBe(0);
    expect(s.energyKwhPerM2).toBe(0);
  });
});

describe('heatmap', () => {
  it('normalise la case la plus fréquentée à 1', () => {
    const grid = heatmap([{ x: 1, y: 1 }, { x: 2, y: 2 }, { x: 19, y: 11 }], 2, 2);
    expect(grid).toEqual([
      [1, 0],
      [0, 0.5],
    ]);
  });

  it('borne les coordonnées hors du plan', () => {
    const grid = heatmap([{ x: 50, y: -5 }], 2, 2);
    expect(grid[0][1]).toBe(1);
  });

  it('round arrondit correctement', () => {
    expect(round(1.256, 2)).toBe(1.26);
  });
});
