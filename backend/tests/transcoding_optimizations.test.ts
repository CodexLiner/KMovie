import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { HardwareAccelerationService } from '../src/modules/processing/hardware-acceleration.service';
import { RenditionProfileManager } from '../src/modules/processing/rendition-profiles';
import { ProcessingScheduler } from '../src/modules/processing/processing-scheduler';
import { VideoProcessService } from '../src/modules/processing/processing.service';
import { StorageService } from '../src/modules/storage/storage.service';
import { Database } from '../src/database/pool';
import { ResolutionLabel, MovieStatus, ProcessingJobStatus } from '../src/core/enums';

describe('Video Transcoding & Performance Optimizations Test Suite', () => {
  beforeAll(async () => {
    StorageService.init();
  });

  describe('1. Hardware Acceleration Detection & Fallback', () => {
    it('should detect available encoder capabilities without crashing', async () => {
      HardwareAccelerationService.resetCache();
      const cap = await HardwareAccelerationService.getEncoderCapabilities();

      expect(cap).toBeDefined();
      expect(cap.encoder).toBeDefined();
      expect(typeof cap.isHardware).toBe('boolean');
      expect(cap.tested).toBe(true);
    });

    it('should generate valid FFmpeg encoder CLI arguments for all encoders', () => {
      const rendition = {
        label: ResolutionLabel.RES_720P,
        width: 1280,
        height: 720,
        bitrateKbps: 2800,
        audioBitrateKbps: 128,
        priority: 2,
      };

      const libx264Args = HardwareAccelerationService.getVideoEncoderArgs(
        { encoder: 'libx264', isHardware: false, name: 'libx264', tested: true },
        rendition,
        48
      );
      expect(libx264Args).toContain('-c:v libx264');
      expect(libx264Args).toContain('-b:v 2800k');
      expect(libx264Args).toContain('-g 48');
      expect(libx264Args).toContain('-pix_fmt yuv420p');

      const nvencArgs = HardwareAccelerationService.getVideoEncoderArgs(
        { encoder: 'h264_nvenc', isHardware: true, name: 'NVENC', tested: true },
        rendition,
        48
      );
      expect(nvencArgs).toContain('-c:v h264_nvenc');

      const vtArgs = HardwareAccelerationService.getVideoEncoderArgs(
        { encoder: 'h264_videotoolbox', isHardware: true, name: 'VideoToolbox', tested: true },
        rendition,
        48
      );
      expect(vtArgs).toContain('-c:v h264_videotoolbox');
    });
  });

  describe('2. Smart Resolution Generation (Upscaling Prevention)', () => {
    it('should filter out 1080p when source is 720p', () => {
      const renditions = RenditionProfileManager.getApplicableRenditions(1280, 720);
      const labels = renditions.map((r) => r.label);

      expect(labels).toContain(ResolutionLabel.RES_720P);
      expect(labels).toContain(ResolutionLabel.RES_480P);
      expect(labels).toContain(ResolutionLabel.RES_360P);
      expect(labels).not.toContain(ResolutionLabel.RES_1080P);
    });

    it('should generate all profiles when source is 1080p', () => {
      const renditions = RenditionProfileManager.getApplicableRenditions(1920, 1080);
      const labels = renditions.map((r) => r.label);

      expect(labels).toContain(ResolutionLabel.RES_1080P);
      expect(labels).toContain(ResolutionLabel.RES_720P);
      expect(labels).toContain(ResolutionLabel.RES_480P);
      expect(labels).toContain(ResolutionLabel.RES_360P);
    });

    it('should only generate 360p and 480p when source is 480p', () => {
      const renditions = RenditionProfileManager.getApplicableRenditions(854, 480);
      const labels = renditions.map((r) => r.label);

      expect(labels).toEqual([ResolutionLabel.RES_360P, ResolutionLabel.RES_480P]);
    });

    it('should always select 720p as primary rendition when available, otherwise highest eligible', () => {
      const rends1080 = RenditionProfileManager.getApplicableRenditions(1920, 1080);
      expect(RenditionProfileManager.getPrimaryRendition(rends1080).label).toBe(ResolutionLabel.RES_720P);

      const rends480 = RenditionProfileManager.getApplicableRenditions(854, 480);
      expect(RenditionProfileManager.getPrimaryRendition(rends480).label).toBe(ResolutionLabel.RES_480P);
    });
  });

  describe('3. Intelligent Processing Scheduler & Resource Monitoring', () => {
    it('should collect valid host resource metrics', () => {
      const metrics = ProcessingScheduler.getResourceMetrics();

      expect(metrics.totalMemMb).toBeGreaterThan(0);
      expect(metrics.freeMemMb).toBeGreaterThan(0);
      expect(metrics.cpuCount).toBeGreaterThan(0);
      expect(metrics.memoryUsagePercent).toBeGreaterThanOrEqual(0);
      expect(metrics.memoryUsagePercent).toBeLessThanOrEqual(100);
      expect(metrics.timestamp).toBeDefined();
    });

    it('should register and unregister child processes for cancellation', () => {
      const dummyPid = 99999;
      ProcessingScheduler.registerProcess('job-test', '1080p', dummyPid);
      expect(ProcessingScheduler.getResourceMetrics().activeRenditionsCount).toBeGreaterThanOrEqual(1);

      ProcessingScheduler.unregisterProcess('job-test', '1080p');
      expect(ProcessingScheduler.getResourceMetrics().activeRenditionsCount).toBe(0);
    });
  });

  describe('4. End-to-End Real Video Transcoding Pipeline & Progressive Availability', () => {
    let testMovieId: string;
    let videoFileId: string;
    let masterKey: string;
    const realVideoDir = StorageService.getAbsolutePath('masters/real_test');

    beforeAll(async () => {
      if (!fs.existsSync(realVideoDir)) {
        fs.mkdirSync(realVideoDir, { recursive: true });
      }

      // Generate a real 5-second 720p MP4 master with valid AAC audio using FFmpeg
      const uniqueName = `real_master_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.mp4`;
      const realMasterPath = path.join(realVideoDir, uniqueName);
      execSync(
        `ffmpeg -y -f lavfi -i testsrc=duration=5:size=1280x720:rate=24 -f lavfi -i sine=frequency=1000:duration=5:sample_rate=48000 -c:v libx264 -preset ultrafast -c:a aac -pix_fmt yuv420p "${realMasterPath}"`,
        { stdio: 'ignore' }
      );

      masterKey = `masters/real_test/${uniqueName}`;

      const movieRes = await Database.query(
        `INSERT INTO movies (title, original_title, overview, status) 
         VALUES ('Real Transcode Film', 'Real Transcode Film', 'Testing real video pipeline', 'DRAFT')
         RETURNING id`
      );
      testMovieId = movieRes.rows[0].id;

      const vfRes = await Database.query(
        `INSERT INTO video_files 
          (movie_id, original_filename, storage_key, file_size_bytes, duration_seconds, 
           width, height, video_codec, audio_codec, bitrate_kbps, frame_rate)
         VALUES ($1, 'real_master_720p.mp4', $2, 1048576, 5, 1280, 720, 'h264', 'aac', 2800, '24')
         RETURNING id`,
        [testMovieId, masterKey]
      );
      videoFileId = vfRes.rows[0].id;
    });

    afterAll(async () => {
      // Clean up test files
      if (fs.existsSync(realVideoDir)) {
        await fs.promises.rm(realVideoDir, { recursive: true, force: true }).catch(() => {});
      }
      const testHlsDir = StorageService.getAbsolutePath(`hls/${testMovieId}`);
      if (fs.existsSync(testHlsDir)) {
        await fs.promises.rm(testHlsDir, { recursive: true, force: true }).catch(() => {});
      }
    });

    it('should transcode real video, generate encrypted segments, and track rendition statuses', async () => {
      const job = await VideoProcessService.createProcessingJob(
        testMovieId,
        null,
        videoFileId,
        masterKey
      );

      expect(job).toBeDefined();
      expect(job.status).toBe(ProcessingJobStatus.QUEUED);

      // Wait for pipeline execution to complete (5s video takes ~1-2s)
      let attempts = 0;
      let finalJob: any;
      while (attempts < 20) {
        await new Promise((r) => setTimeout(r, 800));
        finalJob = await VideoProcessService.getJobStatus(job.id);
        if (finalJob.status === ProcessingJobStatus.COMPLETED || finalJob.status === ProcessingJobStatus.FAILED) {
          break;
        }
        attempts++;
      }

      expect(finalJob.status).toBe(ProcessingJobStatus.COMPLETED);
      expect(finalJob.progress_percentage).toBe(100);

      // Verify rendition statuses JSONB was populated
      expect(finalJob.rendition_statuses).toBeDefined();
      expect(finalJob.rendition_statuses['720p']).toBeDefined();
      expect(finalJob.rendition_statuses['720p'].status).toBe('COMPLETED');
      expect(finalJob.rendition_statuses['480p'].status).toBe('COMPLETED');
      expect(finalJob.rendition_statuses['360p'].status).toBe('COMPLETED');
      // 1080p should NOT have been generated because source is 720p (upscaling prevented!)
      expect(finalJob.rendition_statuses['1080p']).toBeUndefined();

      // Verify master playlist exists and references generated renditions
      const masterPath = StorageService.getAbsolutePath(`hls/${testMovieId}/master.m3u8`);
      expect(fs.existsSync(masterPath)).toBe(true);
      const masterContent = fs.readFileSync(masterPath, 'utf-8');
      expect(masterContent).toContain('720p/index.m3u8');
      expect(masterContent).toContain('480p/index.m3u8');
      expect(masterContent).toContain('360p/index.m3u8');
      expect(masterContent).not.toContain('1080p/index.m3u8');

      // Verify encrypted segments exist on disk
      const seg720p = StorageService.getAbsolutePath(`hls/${testMovieId}/720p/segment_000.ts`);
      expect(fs.existsSync(seg720p)).toBe(true);
      expect(fs.statSync(seg720p).size).toBeGreaterThan(0);

      // Verify movie transitioned to READY
      const movieRes = await Database.query(`SELECT status FROM movies WHERE id = $1`, [testMovieId]);
      expect(movieRes.rows[0].status).toBe(MovieStatus.READY);
    });

    it('should safely reuse existing renditions without re-encoding on retry', async () => {
      // Fetch latest job
      const prevJobRes = await Database.query(
        `SELECT id FROM processing_jobs WHERE movie_id = $1 ORDER BY created_at DESC LIMIT 1`,
        [testMovieId]
      );
      const prevJobId = prevJobRes.rows[0].id;

      // Trigger non-destructive retry
      const retryResult = await VideoProcessService.retryJob(prevJobId, { forceAll: false });
      expect(retryResult.jobId).toBe(prevJobId);

      // Wait briefly for execution
      await new Promise((r) => setTimeout(r, 1200));

      const jobStatus = await VideoProcessService.getJobStatus(prevJobId);
      expect(jobStatus.status).toBe(ProcessingJobStatus.COMPLETED);

      // Renditions should have been reused safely
      const rend720 = jobStatus.rendition_statuses['720p'];
      expect(rend720.status).toBe('COMPLETED');
    });
  });
});
