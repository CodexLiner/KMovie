import http from 'http';
import { createApp } from './app';
import { config } from './config';
import { logger } from './core/logger';
import { runMigrations } from './database/migrate';
import { seedDatabase } from './database/seed';
import { StorageService } from './modules/storage/storage.service';
import { startBackgroundWorkers } from './workers/cron.worker';

async function bootstrap() {
  try {
    logger.info('Bootstrapping KMovie Backend...');

    // 1. Initialize Storage Engine
    StorageService.init();

    // 2. Run Database Migrations & Seeds
    await runMigrations();
    await seedDatabase();

    // 3. Start Background Workers
    startBackgroundWorkers();

    // 4. Create Express App & HTTP Server
    const app = createApp();
    const server = http.createServer(app);

    server.listen(config.port, () => {
      logger.info(`=======================================================`);
      logger.info(`  KMovie Backend Running in [${config.env}] Mode      `);
      logger.info(`  Server listening on port http://localhost:${config.port}`);
      logger.info(`  API Base URL: http://localhost:${config.port}/api/v1  `);
      logger.info(`=======================================================`);
    });

    // Graceful Shutdown
    const shutdown = async (signal: string) => {
      logger.info(`Received ${signal}. Shutting down gracefully...`);
      server.close(() => {
        logger.info('HTTP server closed.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error('Fatal error during bootstrap:', error);
    process.exit(1);
  }
}

bootstrap();

