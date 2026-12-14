const request = require('supertest');
const { createApp } = require('../src/app');
const { createPool, migrate } = require('../src/db/pool');
const { seed } = require('../src/db/seed');

let app;

beforeAll(async () => {
  // PostgreSQL émulé en mémoire : les tests n'ont besoin d'aucune base installée
  const pool = createPool({ inMemory: true });
  await migrate(pool);
  await seed(pool);
  app = createApp(pool);
});

describe('API SiteSense', () => {
  it('GET /health', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('GET /api/rooms liste les 10 salles', async () => {
    const res = await request(app).get('/api/rooms');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(10);
    expect(res.body[0]).toHaveProperty('name');
    expect(res.body[0]).toHaveProperty('building');
  });

  it('filtre par type et par nom', async () => {
    const meeting = await request(app).get('/api/rooms?type=MEETING');
    expect(meeting.body.length).toBe(3);
    expect(meeting.body.every((r) => r.type === 'MEETING')).toBe(true);
    const search = await request(app).get('/api/rooms?q=serveur');
    expect(search.body).toHaveLength(1);
    expect(search.body[0].name).toBe('Salle serveurs');
  });

  it('refuse un type de salle inconnu', async () => {
    const res = await request(app).get('/api/rooms?type=KITCHEN');
    expect(res.status).toBe(400);
  });

  it('GET /api/rooms/:id renvoie le résumé', async () => {
    const res = await request(app).get('/api/rooms/1');
    expect(res.status).toBe(200);
    expect(res.body.summary.days).toBe(7);
    expect(res.body.summary.energyKwh).toBeGreaterThan(0);
    expect(res.body.summary.comfortRate).toBeGreaterThanOrEqual(0);
  });

  it('404 pour une salle inexistante, 400 pour un id invalide', async () => {
    expect((await request(app).get('/api/rooms/999')).status).toBe(404);
    expect((await request(app).get('/api/rooms/abc')).status).toBe(400);
  });

  it('GET /api/rooms/:id/days', async () => {
    const res = await request(app).get('/api/rooms/2/days');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(7);
    expect(res.body[0].day).toBe('2026-12-13');
    expect(typeof res.body[0].comfortable).toBe('boolean');
  });

  it('GET /api/rooms/:id/events avec carte de chaleur', async () => {
    const res = await request(app).get('/api/rooms/1/events?day=2026-12-08');
    expect(res.status).toBe(200);
    expect(res.body.events.length).toBeGreaterThan(0);
    expect(res.body.events.every((e) => e.day === '2026-12-08')).toBe(true);
    expect(res.body.heatmap).toHaveLength(3);
    expect(Math.max(...res.body.heatmap.flat())).toBe(1);
  });

  it('refuse une date mal formée', async () => {
    expect((await request(app).get('/api/rooms/1/events?day=08-12-2026')).status).toBe(400);
  });

  it('GET /api/buildings', async () => {
    const res = await request(app).get('/api/buildings');
    expect(res.body).toHaveLength(2);
    expect(res.body.reduce((n, b) => n + b.roomCount, 0)).toBe(10);
  });

  it('POST /api/rooms/:id/events ajoute des événements', async () => {
    const res = await request(app)
      .post('/api/rooms/1/events')
      .send({ events: [{ day: '2026-12-08', type: 'leak', hour: 14, x: 15, y: 3, ok: false }] });
    expect(res.status).toBe(201);
    expect(res.body.inserted).toBe(1);

    const after = await request(app).get('/api/rooms/1/events?day=2026-12-08&type=leak');
    expect(after.body.events.some((e) => e.hour === 14 && e.x === 15)).toBe(true);
  });

  it('POST refuse des coordonnées hors du plan', async () => {
    const res = await request(app)
      .post('/api/rooms/1/events')
      .send({ events: [{ day: '2026-12-08', type: 'motion', hour: 10, x: 300, y: 3 }] });
    expect(res.status).toBe(400);
  });

  it('POST sur une salle inexistante renvoie 404', async () => {
    const res = await request(app)
      .post('/api/rooms/99/events')
      .send({ events: [{ day: '2026-12-08', type: 'door', hour: 10, x: 1, y: 6 }] });
    expect(res.status).toBe(404);
  });
});
