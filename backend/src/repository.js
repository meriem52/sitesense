/**
 * Accès aux données. Toutes les requêtes sont paramétrées ($1, $2...)
 * pour éviter les injections SQL.
 */
function createRepository(pool) {
  return {
    async listRooms({ type, q } = {}) {
      const where = [];
      const params = [];
      if (type) {
        params.push(type);
        where.push(`r.type = $${params.length}`);
      }
      if (q) {
        params.push(`%${q.toLowerCase()}%`);
        where.push(`LOWER(r.name) LIKE $${params.length}`);
      }
      const { rows } = await pool.query(
        `SELECT r.id, r.name, r.type, r.floor, r.area_m2, b.name AS building_name
           FROM rooms r JOIN buildings b ON b.id = r.building_id
          ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
          ORDER BY b.name, r.floor, r.name`,
        params,
      );
      return rows;
    },

    async getRoom(id) {
      const { rows } = await pool.query(
        `SELECT r.id, r.name, r.type, r.floor, r.area_m2,
                b.name AS building_name, b.city AS building_city
           FROM rooms r JOIN buildings b ON b.id = r.building_id
          WHERE r.id = $1`,
        [id],
      );
      return rows[0] || null;
    },

    async getRoomDays(roomId) {
      const { rows } = await pool.query(
        `SELECT day, energy_kwh, avg_temp_c, max_temp_c, avg_co2_ppm, occupancy_hours, alerts
           FROM room_daily_stats
          WHERE room_id = $1
          ORDER BY day DESC`,
        [roomId],
      );
      return rows;
    },

    async getRoomEvents(roomId, { day, type } = {}) {
      const params = [roomId];
      let sql = `SELECT id, day, type, hour, x, y, ok FROM room_events WHERE room_id = $1`;
      if (day) {
        params.push(day);
        sql += ` AND day = $${params.length}`;
      }
      if (type) {
        params.push(type);
        sql += ` AND type = $${params.length}`;
      }
      sql += ' ORDER BY day, hour, id';
      const { rows } = await pool.query(sql, params);
      return rows;
    },

    async listBuildings() {
      const { rows } = await pool.query(
        `SELECT b.id, b.name, b.city, COUNT(r.id)::int AS room_count
           FROM buildings b LEFT JOIN rooms r ON r.building_id = b.id
          GROUP BY b.id, b.name, b.city
          ORDER BY b.name`,
      );
      return rows;
    },

    /** Ajout d'événements en lot (ex. : envoyés par la passerelle des capteurs). */
    async insertEvents(roomId, events) {
      const inserted = [];
      for (const e of events) {
        const { rows } = await pool.query(
          `INSERT INTO room_events (room_id, day, type, hour, x, y, ok)
           VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
          [roomId, e.day, e.type, e.hour, e.x, e.y, e.ok],
        );
        inserted.push(rows[0].id);
      }
      return inserted;
    },
  };
}

module.exports = { createRepository };
