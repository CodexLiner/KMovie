"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.runMigrations = runMigrations;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const pool_1 = require("./pool");
const logger_1 = require("../core/logger");
async function runMigrations() {
    logger_1.logger.info('Starting database migrations...');
    // Create migrations table if not exists
    await pool_1.Database.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
    const migrationsDir = path_1.default.join(__dirname, 'migrations');
    if (!fs_1.default.existsSync(migrationsDir)) {
        logger_1.logger.warn(`Migrations directory not found at ${migrationsDir}`);
        return;
    }
    const files = fs_1.default.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
    for (const file of files) {
        const existing = await pool_1.Database.query('SELECT 1 FROM _migrations WHERE name = $1', [file]);
        if (existing.rowCount && existing.rowCount > 0) {
            logger_1.logger.info(`Migration ${file} already applied.`);
            continue;
        }
        logger_1.logger.info(`Applying migration: ${file}`);
        const sql = fs_1.default.readFileSync(path_1.default.join(migrationsDir, file), 'utf-8');
        const client = await pool_1.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query(sql);
            await client.query('INSERT INTO _migrations (name) VALUES ($1)', [file]);
            await client.query('COMMIT');
            logger_1.logger.info(`Successfully applied migration: ${file}`);
        }
        catch (error) {
            await client.query('ROLLBACK');
            logger_1.logger.error(`Migration ${file} failed:`, error);
            throw error;
        }
        finally {
            client.release();
        }
    }
    logger_1.logger.info('All migrations completed successfully.');
}
if (require.main === module) {
    runMigrations()
        .then(() => process.exit(0))
        .catch((err) => {
        console.error(err);
        process.exit(1);
    });
}
//# sourceMappingURL=migrate.js.map