"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = __importDefault(require("http"));
const app_1 = require("./app");
const config_1 = require("./config");
const logger_1 = require("./core/logger");
const migrate_1 = require("./database/migrate");
const seed_1 = require("./database/seed");
const storage_service_1 = require("./modules/storage/storage.service");
const cron_worker_1 = require("./workers/cron.worker");
async function bootstrap() {
    try {
        logger_1.logger.info('Bootstrapping KMovie Backend...');
        // 1. Initialize Storage Engine
        storage_service_1.StorageService.init();
        // 2. Run Database Migrations & Seeds
        await (0, migrate_1.runMigrations)();
        await (0, seed_1.seedDatabase)();
        // 3. Start Background Workers
        (0, cron_worker_1.startBackgroundWorkers)();
        // 4. Create Express App & HTTP Server
        const app = (0, app_1.createApp)();
        const server = http_1.default.createServer(app);
        server.listen(config_1.config.port, () => {
            logger_1.logger.info(`=======================================================`);
            logger_1.logger.info(`  KMovie Backend Running in [${config_1.config.env}] Mode      `);
            logger_1.logger.info(`  Server listening on port http://localhost:${config_1.config.port}`);
            logger_1.logger.info(`  API Base URL: http://localhost:${config_1.config.port}/api/v1  `);
            logger_1.logger.info(`=======================================================`);
        });
        // Graceful Shutdown
        const shutdown = async (signal) => {
            logger_1.logger.info(`Received ${signal}. Shutting down gracefully...`);
            server.close(() => {
                logger_1.logger.info('HTTP server closed.');
                process.exit(0);
            });
        };
        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));
    }
    catch (error) {
        logger_1.logger.error('Fatal error during bootstrap:', error);
        process.exit(1);
    }
}
bootstrap();
//# sourceMappingURL=server.js.map