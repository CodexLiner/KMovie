import fs from 'fs';
import { Database } from '../../database/pool';
import { StorageService } from '../storage/storage.service';
import { AuditService } from '../audit/audit.service';
import {
  NotFoundError,
  ConflictError,
  UnprocessableEntityError,
} from '../../core/errors';
import { VideoProcessService } from '../processing/processing.service';
import { MovieStatus, UploadJobStatus, AuditAction, AuditEntityType } from '../../core/enums';

export class UploadService {
  static async initiateUpload(
    adminId: string,
    data: {
      movieId: string;
      episodeId?: string;
      fileName: string;
      fileSizeBytes: number;
      mimeType: string;
      totalParts: number;
    },
    ipAddress: string,
    userAgent?: string
  ) {
    // 1. Verify Movie exists
    const movieRes = await Database.query(`SELECT id, status FROM movies WHERE id = $1`, [data.movieId]);
    if (movieRes.rowCount === 0) {
      throw new NotFoundError('Movie not found');
    }

    // 2. Prevent duplicate upload jobs for the same movie / episode
    const activeJobRes = data.episodeId
      ? await Database.query(
          `SELECT id FROM upload_jobs
           WHERE movie_id = $1 AND episode_id = $2 AND status IN ($3, $4) AND expires_at > CURRENT_TIMESTAMP`,
          [data.movieId, data.episodeId, UploadJobStatus.INITIALIZED, UploadJobStatus.UPLOADING]
        )
      : await Database.query(
          `SELECT id FROM upload_jobs 
           WHERE movie_id = $1 AND episode_id IS NULL AND status IN ($2, $3) AND expires_at > CURRENT_TIMESTAMP`,
          [data.movieId, UploadJobStatus.INITIALIZED, UploadJobStatus.UPLOADING]
        );
    if (activeJobRes.rowCount && activeJobRes.rowCount > 0) {
      throw new ConflictError('An active upload job is already in progress for this target');
    }

    // 3. Create UploadJob
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24); // 24-hour upload session window

    const jobRes = await Database.query(
      `INSERT INTO upload_jobs 
        (movie_id, episode_id, admin_id, file_name, file_size_bytes, mime_type, total_parts, status, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        data.movieId,
        data.episodeId || null,
        adminId,
        data.fileName,
        data.fileSizeBytes,
        data.mimeType,
        data.totalParts,
        UploadJobStatus.INITIALIZED,
        expiresAt,
      ]
    );

    const job = jobRes.rows[0];

    // Transition movie status to UPLOADING only if not already published or ready
    if (movieRes.rows[0].status !== MovieStatus.LIVE && movieRes.rows[0].status !== MovieStatus.READY) {
      await Database.query(`UPDATE movies SET status = $1 WHERE id = $2`, [MovieStatus.UPLOADING, data.movieId]);
    }

    await AuditService.log({
      adminId,
      action: AuditAction.VIDEO_UPLOAD_INITIATE,
      entityType: AuditEntityType.UPLOAD_JOB,
      entityId: job.id,
      ipAddress,
      userAgent,
      payloadAfter: { movieId: data.movieId, fileName: data.fileName, size: data.fileSizeBytes },
    });

    return {
      uploadJobId: job.id,
      uploadJob: job,
      movieId: data.movieId,
      totalParts: data.totalParts,
      uploadUrlTemplate: `/api/v1/admin/uploads/${job.id}/part/{partNumber}`,
      expiresAt: job.expires_at,
    };
  }

  static async uploadPart(
    uploadJobId: string,
    partNumber: number,
    buffer: Buffer
  ) {
    const jobRes = await Database.query(`SELECT * FROM upload_jobs WHERE id = $1`, [uploadJobId]);
    if (jobRes.rowCount === 0) {
      throw new NotFoundError('Upload job not found');
    }

    const job = jobRes.rows[0];
    if (job.status !== UploadJobStatus.INITIALIZED && job.status !== UploadJobStatus.UPLOADING) {
      throw new ConflictError(`Cannot upload part. Job status is ${job.status}`);
    }

    if (new Date(job.expires_at) < new Date()) {
      throw new UnprocessableEntityError('Upload session has expired');
    }

    if (partNumber < 1 || partNumber > job.total_parts) {
      throw new UnprocessableEntityError(`Invalid part number ${partNumber}. Total parts: ${job.total_parts}`);
    }

    // Save part chunk to private storage
    await StorageService.savePart(uploadJobId, partNumber, buffer);

    // Compute actual unique part files on disk to guarantee idempotency and avoid counter race conditions
    const partDir = StorageService.getAbsolutePath(`uploads/parts/${uploadJobId}`);
    let actualPartsCount = 1;
    if (fs.existsSync(partDir)) {
      const existingParts = fs.readdirSync(partDir).filter((f) => f.startsWith('part_'));
      actualPartsCount = existingParts.length;
    }

    // Update job progress idempotently
    await Database.query(
      `UPDATE upload_jobs 
       SET uploaded_parts = $1, status = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3`,
      [actualPartsCount, UploadJobStatus.UPLOADING, uploadJobId]
    );

    return { uploadJobId, partNumber, status: 'CHUNK_STORED' };
  }

  static async getUploadProgress(uploadJobId: string) {
    const jobRes = await Database.query(`SELECT * FROM upload_jobs WHERE id = $1`, [uploadJobId]);
    if (jobRes.rowCount === 0) {
      throw new NotFoundError('Upload job not found');
    }
    const job = jobRes.rows[0];
    return {
      uploadJobId: job.id,
      movieId: job.movie_id,
      status: job.status,
      totalParts: job.total_parts,
      uploadedParts: job.uploaded_parts,
      progressPercentage: Math.round((job.uploaded_parts / job.total_parts) * 100),
      expiresAt: job.expires_at,
    };
  }

  static async completeUpload(
    adminId: string,
    uploadJobId: string,
    expectedSha256: string | undefined,
    ipAddress: string,
    userAgent?: string
  ) {
    const jobRes = await Database.query(`SELECT * FROM upload_jobs WHERE id = $1`, [uploadJobId]);
    if (jobRes.rowCount === 0) {
      throw new NotFoundError('Upload job not found');
    }

    const job = jobRes.rows[0];
    const destinationKey = `masters/${job.movie_id}/master_${Date.now()}.mp4`;

    // Assemble parts
    const { sha256, totalSizeBytes } = await StorageService.assembleParts(
      uploadJobId,
      job.total_parts,
      destinationKey
    );

    // Verify SHA-256 if provided
    if (expectedSha256 && expectedSha256.toLowerCase() !== sha256.toLowerCase()) {
      await Database.query(
        `UPDATE upload_jobs SET status = $1, error_message = 'SHA-256 checksum mismatch' WHERE id = $2`,
        [UploadJobStatus.FAILED, uploadJobId]
      );
      throw new UnprocessableEntityError('File integrity verification failed: Checksum mismatch');
    }

    // Mark upload job completed
    await Database.query(
      `UPDATE upload_jobs 
       SET status = $1, sha256_checksum = $2, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3`,
      [UploadJobStatus.COMPLETED, sha256, uploadJobId]
    );

    // Register video file in video_files
    const videoFileRes = await Database.query(
      `INSERT INTO video_files 
        (movie_id, original_filename, storage_key, file_size_bytes, duration_seconds, 
         width, height, video_codec, audio_codec, bitrate_kbps, frame_rate)
       VALUES ($1, $2, $3, $4, 0, 1920, 1080, 'h264', 'aac', 5000, '24')
       RETURNING *`,
      [job.movie_id, job.file_name, destinationKey, totalSizeBytes]
    );

    const videoFile = videoFileRes.rows[0];

    // If this upload belongs to a specific episode, link video_file_id to that episode
    if (job.episode_id) {
      await Database.query(
        `UPDATE episodes SET video_file_id = $1, status = 'LIVE' WHERE id = $2`,
        [videoFile.id, job.episode_id]
      );
    }

    // Transition movie status to PROCESSING
    await Database.query(
      `UPDATE movies SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
      [MovieStatus.PROCESSING, job.movie_id]
    );

    // Queue video processing job
    const processingJob = await VideoProcessService.createProcessingJob(
      job.movie_id,
      uploadJobId,
      videoFile.id,
      destinationKey
    );

    await AuditService.log({
      adminId,
      action: AuditAction.VIDEO_UPLOAD_COMPLETE,
      entityType: AuditEntityType.UPLOAD_JOB,
      entityId: uploadJobId,
      ipAddress,
      userAgent,
      payloadAfter: { sha256, storageKey: destinationKey },
    });

    return {
      message: 'Upload completed and verified. Transcoding queued.',
      uploadJobId,
      processingJobId: processingJob.id,
      status: MovieStatus.PROCESSING,
    };
  }

  static async cancelUpload(
    adminId: string,
    uploadJobId: string,
    ipAddress: string,
    userAgent?: string
  ) {
    const jobRes = await Database.query(`SELECT * FROM upload_jobs WHERE id = $1`, [uploadJobId]);
    if (jobRes.rowCount === 0) {
      throw new NotFoundError('Upload job not found');
    }
    const job = jobRes.rows[0];

    await Database.query(`UPDATE upload_jobs SET status = $1 WHERE id = $2`, [UploadJobStatus.CANCELLED, uploadJobId]);
    await Database.query(`UPDATE movies SET status = $1 WHERE id = $2`, [MovieStatus.DRAFT, job.movie_id]);

    await AuditService.log({
      adminId,
      action: AuditAction.VIDEO_UPLOAD_CANCEL,
      entityType: AuditEntityType.UPLOAD_JOB,
      entityId: uploadJobId,
      ipAddress,
      userAgent,
    });

    return { message: 'Upload cancelled successfully' };
  }
}
