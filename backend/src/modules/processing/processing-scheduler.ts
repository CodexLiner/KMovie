import os from 'os';
import { logger } from '../../core/logger';
import { config } from '../../config';
import { Database } from '../../database/pool';
import { ProcessingJobStatus, ProcessingStage } from '../../core/enums';

export interface ResourceMetrics {
  freeMemMb: number;
  totalMemMb: number;
  memoryUsagePercent: number;
  cpuLoad1Min: number;
  cpuCount: number;
  activeJobsCount: number;
  activeRenditionsCount: number;
  timestamp: string;
}

export interface QueuedJobTask {
  jobId: string;
  movieId: string;
  videoFileId: string;
  masterStorageKey: string;
  priority: number;
  addedAt: number;
}

export class ProcessingScheduler {
  private static activeJobs = new Map<string, QueuedJobTask>();
  private static activeProcesses = new Map<string, number>(); // renditionKey -> child PID
  private static queue: QueuedJobTask[] = [];
  private static isProcessingQueue = false;

  /**
   * Samples current system resource metrics.
   */
  static getResourceMetrics(): ResourceMetrics {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    const cpus = os.cpus();
    const loadAvg = os.loadavg();

    return {
      freeMemMb: Math.round(freeMem / (1024 * 1024)),
      totalMemMb: Math.round(totalMem / (1024 * 1024)),
      memoryUsagePercent: Math.round((usedMem / totalMem) * 100),
      cpuLoad1Min: parseFloat(loadAvg[0].toFixed(2)),
      cpuCount: cpus.length,
      activeJobsCount: this.activeJobs.size,
      activeRenditionsCount: this.activeProcesses.size,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Checks whether the host system has enough capacity to admit another job or rendition.
   */
  static isResourceConstrained(): boolean {
    if (config.env === 'test' || process.env.NODE_ENV === 'test') {
      return false;
    }

    const metrics = this.getResourceMetrics();
    // On macOS / Darwin, os.freemem() excludes disk cache and inactive pages.
    const minFreeThresholdMb = os.platform() === 'darwin' ? 25 : 150;

    if (metrics.freeMemMb < minFreeThresholdMb) {
      logger.warn(`[SCHEDULER] Low system memory: ${metrics.freeMemMb}MB free. Throttling admissions.`);
      return true;
    }
    if (metrics.cpuLoad1Min > metrics.cpuCount * 4.0) {
      logger.warn(`[SCHEDULER] High CPU load average (${metrics.cpuLoad1Min} on ${metrics.cpuCount} cores). Throttling.`);
      return true;
    }
    return false;
  }

  /**
   * Registers an active rendition child process PID for monitoring and cancellation.
   */
  static registerProcess(jobId: string, label: string, pid: number) {
    this.activeProcesses.set(`${jobId}:${label}`, pid);
  }

  /**
   * Unregisters a finished or killed child process.
   */
  static unregisterProcess(jobId: string, label: string) {
    this.activeProcesses.delete(`${jobId}:${label}`);
  }

  /**
   * Terminates active child processes for a cancelled job.
   */
  static killJobProcesses(jobId: string) {
    for (const [key, pid] of this.activeProcesses.entries()) {
      if (key.startsWith(`${jobId}:`)) {
        try {
          process.kill(pid, 'SIGTERM');
          logger.info(`[SCHEDULER] Sent SIGTERM to child process ${pid} for job ${jobId}`);
        } catch (e: any) {
          // Process may have already exited
        }
        this.activeProcesses.delete(key);
      }
    }
  }

  /**
   * Returns current active jobs count.
   */
  static getActiveJobsCount(): number {
    return this.activeJobs.size;
  }

  /**
   * Checks if a job or movie is currently already executing.
   */
  static isJobRunning(jobId: string, movieId: string): boolean {
    if (this.activeJobs.has(jobId)) return true;
    for (const task of this.activeJobs.values()) {
      if (task.movieId === movieId) return true;
    }
    return false;
  }

  /**
   * Enqueues or dispatches a processing job subject to concurrency limits.
   */
  static enqueueJob(
    task: QueuedJobTask,
    executeCallback: (task: QueuedJobTask) => Promise<void>
  ) {
    if (this.isJobRunning(task.jobId, task.movieId)) {
      logger.warn(`[SCHEDULER] Job ${task.jobId} for movie ${task.movieId} is already actively running.`);
      return;
    }

    const maxConcurrentJobs = config.transcoding.maxConcurrentJobs || 2;
    if (this.activeJobs.size < maxConcurrentJobs && !this.isResourceConstrained()) {
      this.activeJobs.set(task.jobId, task);
      executeCallback(task).finally(() => {
        this.activeJobs.delete(task.jobId);
        this.processNext(executeCallback);
      });
    } else {
      logger.info(`[SCHEDULER] Concurrency limit (${maxConcurrentJobs}) or resource constraint reached. Enqueueing Job ${task.jobId}.`);
      this.queue.push(task);
      this.queue.sort((a, b) => b.priority - a.priority || a.addedAt - b.addedAt);
    }
  }

  private static processNext(executeCallback: (task: QueuedJobTask) => Promise<void>) {
    const maxConcurrentJobs = config.transcoding.maxConcurrentJobs || 2;
    if (this.activeJobs.size >= maxConcurrentJobs || this.queue.length === 0 || this.isResourceConstrained()) {
      return;
    }

    const nextTask = this.queue.shift();
    if (nextTask) {
      this.activeJobs.set(nextTask.jobId, nextTask);
      executeCallback(nextTask).finally(() => {
        this.activeJobs.delete(nextTask.jobId);
        this.processNext(executeCallback);
      });
    }
  }

  /**
   * Startup recovery: marks orphaned or crashed PROCESSING jobs from previous runs.
   */
  static async recoverOrphanedJobs() {
    try {
      const res = await Database.query(
        `SELECT id, movie_id, retry_count, max_retries 
         FROM processing_jobs 
         WHERE status = $1 AND updated_at < NOW() - INTERVAL '10 minutes'`,
        [ProcessingJobStatus.PROCESSING]
      );

      for (const row of res.rows) {
        if (row.retry_count < row.max_retries) {
          logger.warn(`[SCHEDULER] Recovering orphaned job ${row.id} into QUEUED status`);
          await Database.query(
            `UPDATE processing_jobs 
             SET status = $1, current_stage = $2, error_message = 'Recovered after ungraceful worker termination',
                 retry_count = retry_count + 1, updated_at = CURRENT_TIMESTAMP 
             WHERE id = $3`,
            [ProcessingJobStatus.QUEUED, ProcessingStage.QUEUED, row.id]
          );
        } else {
          logger.error(`[SCHEDULER] Marking abandoned job ${row.id} as FAILED (retries exhausted)`);
          await Database.query(
            `UPDATE processing_jobs 
             SET status = $1, error_message = 'Job timed out after worker restart', updated_at = CURRENT_TIMESTAMP 
             WHERE id = $2`,
            [ProcessingJobStatus.FAILED, row.id]
          );
        }
      }
    } catch (err: any) {
      logger.error('[SCHEDULER] Error during orphaned job recovery:', err);
    }
  }
}
