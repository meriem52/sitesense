const { createApp } = require('./app');
const { createPool, migrate } = require('./db/pool');
const { seed } = require('./db/seed');

const PORT = Number(process.env.PORT) || 3000;

(async () => {
  const pool = createPool();
  if (process.env.DB_IN_MEMORY === '1') {
    // Mode démo : base en mémoire, créée et remplie au démarrage
    await migrate(pool);
    await seed(pool);
    console.log('Base PostgreSQL en mémoire (pg-mem) prête avec les données de démo.');
  }
  createApp(pool).listen(PORT, '0.0.0.0', () => {
    console.log(`API SiteSense sur http://localhost:${PORT}`);
  });
})().catch((err) => {
  console.error('Démarrage impossible :', err.message);
  process.exit(1);
});
