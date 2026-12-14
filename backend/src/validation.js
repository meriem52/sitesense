const { z } = require('zod');

const ROOM_TYPES = ['OFFICE', 'MEETING', 'LAB', 'STORAGE'];
const EVENT_TYPES = ['motion', 'temperature', 'co2', 'door', 'leak'];
const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date attendue au format AAAA-MM-JJ');

const idParam = z.coerce.number().int().positive();

const roomsQuery = z.object({
  type: z.enum(ROOM_TYPES).optional(),
  q: z.string().trim().min(1).max(50).optional(),
});

const eventsQuery = z.object({
  day: isoDay.optional(),
  type: z.enum(EVENT_TYPES).optional(),
});

const eventSchema = z.object({
  day: isoDay,
  type: z.enum(EVENT_TYPES),
  hour: z.number().int().min(0).max(23),
  x: z.number().min(0).max(20),
  y: z.number().min(0).max(12),
  ok: z.boolean().default(true),
});

const eventsBody = z.object({
  events: z.array(eventSchema).min(1).max(500),
});

module.exports = { idParam, roomsQuery, eventsQuery, eventsBody };
