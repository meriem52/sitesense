const express = require('express');
const cors = require('cors');
const { z } = require('zod');
const { createRepository } = require('./repository');
const { roomSummary, heatmap, isComfortable } = require('./stats');
const { idParam, roomsQuery, eventsQuery, eventsBody } = require('./validation');

const toDay = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10));

const toRoom = (r) => ({
  id: r.id,
  name: r.name,
  type: r.type,
  floor: r.floor,
  areaM2: Number(r.area_m2),
  building: r.building_name,
  ...(r.building_city ? { city: r.building_city } : {}),
});

function createApp(pool) {
  const repo = createRepository(pool);
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  app.get('/api/rooms', async (req, res) => {
    const filters = roomsQuery.parse(req.query);
    const rows = await repo.listRooms(filters);
    res.json(rows.map(toRoom));
  });

  app.get('/api/rooms/:id', async (req, res) => {
    const id = idParam.parse(req.params.id);
    const room = await repo.getRoom(id);
    if (!room) return res.status(404).json({ error: 'Salle introuvable' });
    const days = await repo.getRoomDays(id);
    res.json({ ...toRoom(room), summary: roomSummary(days, Number(room.area_m2)) });
  });

  app.get('/api/rooms/:id/days', async (req, res) => {
    const id = idParam.parse(req.params.id);
    if (!(await repo.getRoom(id))) return res.status(404).json({ error: 'Salle introuvable' });
    const rows = await repo.getRoomDays(id);
    res.json(
      rows.map((r) => ({
        day: toDay(r.day),
        energyKwh: Number(r.energy_kwh),
        avgTempC: Number(r.avg_temp_c),
        maxTempC: Number(r.max_temp_c),
        avgCo2Ppm: Number(r.avg_co2_ppm),
        occupancyHours: Number(r.occupancy_hours),
        alerts: r.alerts,
        comfortable: isComfortable(r),
      })),
    );
  });

  app.get('/api/rooms/:id/events', async (req, res) => {
    const id = idParam.parse(req.params.id);
    if (!(await repo.getRoom(id))) return res.status(404).json({ error: 'Salle introuvable' });
    const filters = eventsQuery.parse(req.query);
    const events = (await repo.getRoomEvents(id, filters)).map((e) => ({
      id: e.id,
      day: toDay(e.day),
      type: e.type,
      hour: e.hour,
      x: Number(e.x),
      y: Number(e.y),
      ok: e.ok,
    }));
    res.json({ events, heatmap: heatmap(events.filter((e) => e.type === 'motion')) });
  });

  app.get('/api/buildings', async (_req, res) => {
    const rows = await repo.listBuildings();
    res.json(rows.map((b) => ({ id: b.id, name: b.name, city: b.city, roomCount: b.room_count })));
  });

  // Point d'entrée pour la passerelle des capteurs qui envoie les événements détectés
  app.post('/api/rooms/:id/events', async (req, res) => {
    const roomId = idParam.parse(req.params.id);
    if (!(await repo.getRoom(roomId))) {
      return res.status(404).json({ error: 'Salle introuvable' });
    }
    const { events } = eventsBody.parse(req.body);
    const ids = await repo.insertEvents(roomId, events);
    res.status(201).json({ inserted: ids.length, ids });
  });

  app.use((_req, res) => res.status(404).json({ error: 'Route inconnue' }));

  // Gestion centralisée des erreurs (Express 5 transmet les erreurs async ici)
  app.use((err, _req, res, _next) => {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Requête invalide', details: err.issues });
    }
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'JSON invalide' });
    }
    console.error(err);
    res.status(500).json({ error: 'Erreur interne' });
  });

  return app;
}

module.exports = { createApp };
