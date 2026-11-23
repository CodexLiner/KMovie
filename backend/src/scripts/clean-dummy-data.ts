import dotenv from 'dotenv';
dotenv.config();

import fs from 'fs';
import path from 'path';
import { Database } from '../database/pool';
import { seedDatabase } from '../database/seed';
import { logger } from '../core/logger';
import { config } from '../config';

export async function cleanDummyData() {
  logger.info('Starting full purge of dummy & test data...');

  // 1. Truncate tables with CASCADE
  const tables = [
    'playback_events',
    'playback_sessions',
    'watch_history',
    'watchlist',
    'collection_movies',
    'collections',
    'movie_cast',
    'movie_genres',
    'movie_assets',
    'video_renditions',
    'video_files',
    'processing_jobs',
    'upload_jobs',
    'movies',
    'admin_audit_logs',
    'devices',
    'refresh_tokens',
  ];

  for (const table of tables) {
    try {
      await Database.query(`TRUNCATE TABLE ${table} CASCADE;`);
      logger.info(`Truncated table: ${table}`);
    } catch (err: any) {
      logger.warn(`Could not truncate ${table}: ${err.message}`);
    }
  }

  // 2. Clean storage vault directories
  const vaultPath = path.resolve(process.cwd(), config.storage.localRoot || 'storage_vault');
  const subDirs = ['masters', 'hls', 'keys', 'uploads', 'posters', 'backdrops', 'subtitles', 'audio'];

  for (const sub of subDirs) {
    const dir = path.join(vaultPath, sub);
    if (fs.existsSync(dir)) {
      const items = fs.readdirSync(dir);
      for (const item of items) {
        if (item === '.gitkeep') continue;
        const itemPath = path.join(dir, item);
        try {
          fs.rmSync(itemPath, { recursive: true, force: true });
        } catch (e: any) {
          logger.warn(`Could not remove ${itemPath}: ${e.message}`);
        }
      }
      logger.info(`Cleaned vault directory: ${sub}`);
    } else {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  // 3. Re-verify seeds (superadmin and 18 default genres)
  logger.info('Re-verifying superadmin account and standard genres...');
  await seedDatabase();

  logger.info('Successfully purged all dummy data. System catalog is clean and ready.');
}

if (require.main === module) {
  cleanDummyData()
    .then(() => {
      logger.info('Clean script finished successfully.');
      process.exit(0);
    })
    .catch((err) => {
      logger.error('Error during cleanup:', err);
      process.exit(1);
    });
}
