const fs = require('node:fs');
const path = require('node:path');

const SCHEMA = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');

/**
 * Crée un pool de connexions.
 * - Par défaut : vrai PostgreSQL (variable DATABASE_URL).
 * - DB_IN_MEMORY=1 ou { inMemory: true } : PostgreSQL émulé en mémoire (pg-mem),
 *   pratique pour la démo et les tests, sans rien installer.
 */
function createPool({ inMemory = process.env.DB_IN_MEMORY === '1' } = {}) {
  if (inMemory) {
    const { newDb } = require('pg-mem');
    const mem = newDb();
    const { Pool } = mem.adapters.createPg();
    return new Pool();
  }
  const { Pool, types } = require('pg');
  // Garde les colonnes DATE en texte "AAAA-MM-JJ" (évite les décalages de fuseau horaire)
  types.setTypeParser(1082, (value) => value);
  return new Pool({
    connectionString:
      process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/sitesense',
  });
}

async function migrate(pool) {
  // pg-mem n'aime pas plusieurs requêtes d'un coup avec des index : on découpe.
  const statements = SCHEMA.split(';')
    .map((s) => s.replace(/--.*$/gm, '').trim())
    .filter(Boolean);
  for (const sql of statements) {
    await pool.query(sql);
  }
}

module.exports = { createPool, migrate };
