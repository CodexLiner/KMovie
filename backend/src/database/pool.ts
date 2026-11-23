import { Pool, QueryResult, QueryResultRow } from 'pg';
import { config } from '../config';
import { logger } from '../core/logger';

export const pool = new Pool({
  connectionString: config.db.connectionString,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on('error', (err) => {
  logger.error('Unexpected idle client database error:', err);
});

export class Database {
  static async query<T extends QueryResultRow = any>(
    text: string,
    params?: any[]
  ): Promise<QueryResult<T>> {
    const start = Date.now();
    try {
      const res = await pool.query<T>(text, params);
      const duration = Date.now() - start;
      logger.debug('Executed DB query', { text: text.substring(0, 80), duration, rows: res.rowCount });
      return res;
    } catch (error) {
      logger.error('DB query error:', { text, error });
      throw error;
    }
  }

  static async getClient() {
    return pool.connect();
  }

  static async healthCheck(): Promise<boolean> {
    try {
      const res = await pool.query('SELECT 1 as healthy');
      return res.rows[0]?.healthy === 1;
    } catch (err) {
      logger.error('DB Healthcheck failed:', err);
      return false;
    }
  }
}

