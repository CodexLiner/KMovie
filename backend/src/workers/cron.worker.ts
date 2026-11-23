import cron from 'node-cron';
import { PublishingService } from '../modules/publishing/publishing.service';
import { ProcessingScheduler } from '../modules/processing/processing-scheduler';
import { Database } from '../database/pool';
import { logger } from '../core/logger';
import { config } from '../config';

export function startBackgroundWorkers() {
  logger.info('Initializing background cron workers...');

  // 0. Recover any orphaned processing jobs from previous server run
  ProcessingScheduler.recoverOrphanedJobs().catch((err) =>
    logger.error('[WORKER] Error recovering orphaned processing jobs:', err)
  );

  // 1. Scheduled Movie Publishing Cron (runs every minute: * * * * *)
  cron.schedule('* * * * *', async () => {
    try {
      const publishedCount = await PublishingService.runScheduledPublishingCron();
      if (publishedCount > 0) {
        logger.info(`[WORKER] Published ${publishedCount} scheduled movie(s).`);
      }
    } catch (err) {
      logger.error('[WORKER] Error in scheduled movie publishing cron:', err);
    }
  });

  // 2. Playback Session Heartbeat Cleaner (runs every 2 minutes: */2 * * * *)
  cron.schedule('*/2 * * * *', async () => {
    try {
      const thresholdSeconds = config.playback.heartbeatTimeoutSeconds;
      const res = await Database.query(
        `UPDATE playback_sessions 
         SET status = 'EXPIRED' 
         WHERE status = 'ACTIVE' 
           AND last_heartbeat_at < NOW() - ($1 || ' seconds')::INTERVAL
         RETURNING id`,
        [thresholdSeconds]
      );
      if (res.rowCount && res.rowCount > 0) {
        logger.info(`[WORKER] Reaped ${res.rowCount} expired playback session(s).`);
      }
    } catch (err) {
      logger.error('[WORKER] Error in session reaper cron:', err);
    }
  });

  logger.info('Background cron workers started successfully.');
}

