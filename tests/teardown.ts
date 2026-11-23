import { pool } from '../src/database/pool';

export default async function globalTeardown() {
  await pool.end();
}

