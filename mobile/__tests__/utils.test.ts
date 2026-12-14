import { buildQuery } from '../src/api/client';
import { co2Level, floorLabel, formatDate, shortDate } from '../src/utils/format';
import { heatColor, heatmapCells, markerHeight, toScene } from '../src/utils/floor';

describe('format', () => {
  it('date au format français', () => {
    expect(formatDate('2026-10-05')).toBe('05/10/2026');
    expect(shortDate('2026-10-05')).toBe('05/10');
  });
  it('étage', () => {
    expect(floorLabel(0)).toBe('Rez-de-chaussée');
    expect(floorLabel(2)).toBe('Étage 2');
  });
  it('niveau de CO2', () => {
    expect(co2Level(600)).toBe('Bon');
    expect(co2Level(950)).toBe('Moyen');
    expect(co2Level(1300)).toBe('Mauvais');
  });
});

describe('buildQuery', () => {
  it('ignore les valeurs vides et encode', () => {
    expect(buildQuery({ type: 'LAB', q: undefined })).toBe('?type=LAB');
    expect(buildQuery({ q: 'réserve b' })).toBe('?q=r%C3%A9serve%20b');
    expect(buildQuery({})).toBe('');
  });
});

describe('plan 3D', () => {
  it('centre de la salle = origine de la scène', () => {
    expect(toScene(10, 6)).toEqual([0, 0, 0]);
  });
  it('coin de la salle', () => {
    expect(toScene(0, 0)).toEqual([-4, 0, -2.4]);
  });
  it('ne crée pas de case pour une zone vide', () => {
    const cells = heatmapCells([
      [1, 0],
      [0, 0.5],
    ]);
    expect(cells).toHaveLength(2);
    expect(cells[0].size).toEqual([4, 2.4]);
  });
  it('couleur de chaleur bornée', () => {
    expect(heatColor(0)).toBe('rgb(0, 80, 220)');
    expect(heatColor(2)).toBe('rgb(255, 80, 60)');
  });
  it('une alerte est plus haute qu’une présence', () => {
    expect(markerHeight('leak', false)).toBeGreaterThan(markerHeight('motion'));
    expect(markerHeight('co2', false)).toBeGreaterThan(markerHeight('co2', true));
  });
});
