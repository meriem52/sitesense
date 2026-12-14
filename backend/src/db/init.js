// Initialise une vraie base PostgreSQL : schéma + données de démo.
const { createPool, migrate } = require('./pool');
const { seed } = require('./seed');

(async () => {
  const pool = createPool({ inMemory: false });
  await migrate(pool);
  const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM rooms');
  if (rows[0].n === 0) {
    await seed(pool);
    console.log('Base initialisée avec les données de démo.');
  } else {
    console.log('Base déjà initialisée, rien à faire.');
  }
  await pool.end();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
