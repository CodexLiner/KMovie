"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UploadService = void 0;
const fs_1 = __importDefault(require("fs"));
const pool_1 = require("../../database/pool");
const storage_service_1 = require("../storage/storage.service");
const audit_service_1 = require("../audit/audit.service");
const errors_1 = require("../../core/errors");
const processing_service_1 = require("../processing/processing.service");
const enums_1 = require("../../core/enums");
class UploadService {
    static async initiateUpload(adminId, data, ipAddress, userAgent) {
        // 1. Verify Movie exists
        const movieRes = await pool_1.Database.query(`SELECT id, status FROM movies WHERE id = $1`, [data.movieId]);
        if (movieRes.rowCount === 0) {
            throw new errors_1.NotFoundError('Movie not found');
        }
        // 2. Prevent duplicate upload jobs for the same movie
        const activeJobRes = await pool_1.Database.query(`SELECT id FROM upload_jobs 
       WHERE movie_id = $1 AND status IN ($2, $3) AND expires_at > CURRENT_TIMESTAMP`, [data.movieId, enums_1.UploadJobStatus.INITIALIZED, enums_1.UploadJobStatus.UPLOADING]);
        if (activeJobRes.rowCount && activeJobRes.rowCount > 0) {
            throw new errors_1.ConflictError('An active upload job is already in progress for this movie');
        }
        // 3. Create UploadJob
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 24); // 24-hour upload session window
        const jobRes = await pool_1.Database.query(`INSERT INTO upload_jobs 
        (movie_id, admin_id, file_name, file_size_bytes, mime_type, total_parts, status, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`, [
            data.movieId,
            adminId,
            data.fileName,
            data.fileSizeBytes,
            data.mimeType,
            data.totalParts,
            enums_1.UploadJobStatus.INITIALIZED,
            expiresAt,
        ]);
        const job = jobRes.rows[0];
        // Transition movie status to UPLOADING only if not already published or ready
        if (movieRes.rows[0].status !== enums_1.MovieStatus.LIVE && movieRes.rows[0].status !== enums_1.MovieStatus.READY) {
            await pool_1.Database.query(`UPDATE movies SET status = $1 WHERE id = $2`, [enums_1.MovieStatus.UPLOADING, data.movieId]);
        }
        await audit_service_1.AuditService.log({
            adminId,
            action: enums_1.AuditAction.VIDEO_UPLOAD_INITIATE,
            entityType: enums_1.AuditEntityType.UPLOAD_JOB,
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
    static async uploadPart(uploadJobId, partNumber, buffer) {
        const jobRes = await pool_1.Database.query(`SELECT * FROM upload_jobs WHERE id = $1`, [uploadJobId]);
        if (jobRes.rowCount === 0) {
            throw new errors_1.NotFoundError('Upload job not found');
        }
        const job = jobRes.rows[0];
        if (job.status !== enums_1.UploadJobStatus.INITIALIZED && job.status !== enums_1.UploadJobStatus.UPLOADING) {
            throw new errors_1.ConflictError(`Cannot upload part. Job status is ${job.status}`);
        }
        if (new Date(job.expires_at) < new Date()) {
            throw new errors_1.UnprocessableEntityError('Upload session has expired');
        }
        if (partNumber < 1 || partNumber > job.total_parts) {
            throw new errors_1.UnprocessableEntityError(`Invalid part number ${partNumber}. Total parts: ${job.total_parts}`);
        }
        // Save part chunk to private storage
        await storage_service_1.StorageService.savePart(uploadJobId, partNumber, buffer);
        // Compute actual unique part files on disk to guarantee idempotency and avoid counter race conditions
        const partDir = storage_service_1.StorageService.getAbsolutePath(`uploads/parts/${uploadJobId}`);
        let actualPartsCount = 1;
        if (fs_1.default.existsSync(partDir)) {
            const existingParts = fs_1.default.readdirSync(partDir).filter((f) => f.startsWith('part_'));
            actualPartsCount = existingParts.length;
        }
        // Update job progress idempotently
        await pool_1.Database.query(`UPDATE upload_jobs 
       SET uploaded_parts = $1, status = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3`, [actualPartsCount, enums_1.UploadJobStatus.UPLOADING, uploadJobId]);
        return { uploadJobId, partNumber, status: 'CHUNK_STORED' };
    }
    static async getUploadProgress(uploadJobId) {
        const jobRes = await pool_1.Database.query(`SELECT * FROM upload_jobs WHERE id = $1`, [uploadJobId]);
        if (jobRes.rowCount === 0) {
            throw new errors_1.NotFoundError('Upload job not found');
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
    static async completeUpload(adminId, uploadJobId, expectedSha256, ipAddress, userAgent) {
        const jobRes = await pool_1.Database.query(`SELECT * FROM upload_jobs WHERE id = $1`, [uploadJobId]);
        if (jobRes.rowCount === 0) {
            throw new errors_1.NotFoundError('Upload job not found');
        }
        const job = jobRes.rows[0];
        const destinationKey = `masters/${job.movie_id}/master_${Date.now()}.mp4`;
        // Assemble parts
        const { sha256, totalSizeBytes } = await storage_service_1.StorageService.assembleParts(uploadJobId, job.total_parts, destinationKey);
        // Verify SHA-256 if provided
        if (expectedSha256 && expectedSha256.toLowerCase() !== sha256.toLowerCase()) {
            await pool_1.Database.query(`UPDATE upload_jobs SET status = $1, error_message = 'SHA-256 checksum mismatch' WHERE id = $2`, [enums_1.UploadJobStatus.FAILED, uploadJobId]);
            throw new errors_1.UnprocessableEntityError('File integrity verification failed: Checksum mismatch');
        }
        // Mark upload job completed
        await pool_1.Database.query(`UPDATE upload_jobs 
       SET status = $1, sha256_checksum = $2, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3`, [enums_1.UploadJobStatus.COMPLETED, sha256, uploadJobId]);
        // Register video file in video_files
        const videoFileRes = await pool_1.Database.query(`INSERT INTO video_files 
        (movie_id, original_filename, storage_key, file_size_bytes, duration_seconds, 
         width, height, video_codec, audio_codec, bitrate_kbps, frame_rate)
       VALUES ($1, $2, $3, $4, 0, 1920, 1080, 'h264', 'aac', 5000, '24')
       RETURNING *`, [job.movie_id, job.file_name, destinationKey, totalSizeBytes]);
        const videoFile = videoFileRes.rows[0];
        // Transition movie status to PROCESSING
        await pool_1.Database.query(`UPDATE movies SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`, [enums_1.MovieStatus.PROCESSING, job.movie_id]);
        // Queue video processing job
        const processingJob = await processing_service_1.VideoProcessService.createProcessingJob(job.movie_id, uploadJobId, videoFile.id, destinationKey);
        await audit_service_1.AuditService.log({
            adminId,
            action: enums_1.AuditAction.VIDEO_UPLOAD_COMPLETE,
            entityType: enums_1.AuditEntityType.UPLOAD_JOB,
            entityId: uploadJobId,
            ipAddress,
            userAgent,
            payloadAfter: { sha256, storageKey: destinationKey },
        });
        return {
            message: 'Upload completed and verified. Transcoding queued.',
            uploadJobId,
            processingJobId: processingJob.id,
            status: enums_1.MovieStatus.PROCESSING,
        };
    }
    static async cancelUpload(adminId, uploadJobId, ipAddress, userAgent) {
        const jobRes = await pool_1.Database.query(`SELECT * FROM upload_jobs WHERE id = $1`, [uploadJobId]);
        if (jobRes.rowCount === 0) {
            throw new errors_1.NotFoundError('Upload job not found');
        }
        const job = jobRes.rows[0];
        await pool_1.Database.query(`UPDATE upload_jobs SET status = $1 WHERE id = $2`, [enums_1.UploadJobStatus.CANCELLED, uploadJobId]);
        await pool_1.Database.query(`UPDATE movies SET status = $1 WHERE id = $2`, [enums_1.MovieStatus.DRAFT, job.movie_id]);
        await audit_service_1.AuditService.log({
            adminId,
            action: enums_1.AuditAction.VIDEO_UPLOAD_CANCEL,
            entityType: enums_1.AuditEntityType.UPLOAD_JOB,
            entityId: uploadJobId,
            ipAddress,
            userAgent,
        });
        return { message: 'Upload cancelled successfully' };
    }
}
exports.UploadService = UploadService;
//# sourceMappingURL=upload.service.js.map