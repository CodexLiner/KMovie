"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startBackgroundWorkers = startBackgroundWorkers;
const node_cron_1 = __importDefault(require("node-cron"));
const publishing_service_1 = require("../modules/publishing/publishing.service");
const processing_scheduler_1 = require("../modules/processing/processing-scheduler");
const pool_1 = require("../database/pool");
const logger_1 = require("../core/logger");
const config_1 = require("../config");
function startBackgroundWorkers() {
    logger_1.logger.info('Initializing background cron workers...');
    // 0. Recover any orphaned processing jobs from previous server run
    processing_scheduler_1.ProcessingScheduler.recoverOrphanedJobs().catch((err) => logger_1.logger.error('[WORKER] Error recovering orphaned processing jobs:', err));
    // 1. Scheduled Movie Publishing Cron (runs every minute: * * * * *)
    node_cron_1.default.schedule('* * * * *', async () => {
        try {
            const publishedCount = await publishing_service_1.PublishingService.runScheduledPublishingCron();
            if (publishedCount > 0) {
                logger_1.logger.info(`[WORKER] Published ${publishedCount} scheduled movie(s).`);
            }
        }
        catch (err) {
            logger_1.logger.error('[WORKER] Error in scheduled movie publishing cron:', err);
        }
    });
    // 2. Playback Session Heartbeat Cleaner (runs every 2 minutes: */2 * * * *)
    node_cron_1.default.schedule('*/2 * * * *', async () => {
        try {
            const thresholdSeconds = config_1.config.playback.heartbeatTimeoutSeconds;
            const res = await pool_1.Database.query(`UPDATE playback_sessions 
         SET status = 'EXPIRED' 
         WHERE status = 'ACTIVE' 
           AND last_heartbeat_at < NOW() - ($1 || ' seconds')::INTERVAL
         RETURNING id`, [thresholdSeconds]);
            if (res.rowCount && res.rowCount > 0) {
                logger_1.logger.info(`[WORKER] Reaped ${res.rowCount} expired playback session(s).`);
            }
        }
        catch (err) {
            logger_1.logger.error('[WORKER] Error in session reaper cron:', err);
        }
    });
    logger_1.logger.info('Background cron workers started successfully.');
}
//# sourceMappingURL=cron.worker.js.map