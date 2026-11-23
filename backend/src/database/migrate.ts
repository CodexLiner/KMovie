import fs from 'fs';
import path from 'path';
import { Database, pool } from './pool';
import { logger } from '../core/logger';

export async function runMigrations() {
  logger.info('Starting database migrations...');
  
  // Create migrations table if not exists
  await Database.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const migrationsDir = path.join(__dirname, 'migrations');
  if (!fs.existsSync(migrationsDir)) {
    logger.warn(`Migrations directory not found at ${migrationsDir}`);
    return;
  }

  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();

  for (const file of files) {
    const existing = await Database.query('SELECT 1 FROM _migrations WHERE name = $1', [file]);
    if (existing.rowCount && existing.rowCount > 0) {
      logger.info(`Migration ${file} already applied.`);
      continue;
    }

    logger.info(`Applying migration: ${file}`);
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO _migrations (name) VALUES ($1)', [file]);
      await client.query('COMMIT');
      logger.info(`Successfully applied migration: ${file}`);
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error(`Migration ${file} failed:`, error);
      throw error;
    } finally {
      client.release();
    }
  }

  logger.info('All migrations completed successfully.');
}

if (require.main === module) {
  runMigrations()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

