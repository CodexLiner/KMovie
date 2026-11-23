"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PublishingService = void 0;
const pool_1 = require("../../database/pool");
const errors_1 = require("../../core/errors");
const audit_service_1 = require("../audit/audit.service");
const logger_1 = require("../../core/logger");
const enums_1 = require("../../core/enums");
class PublishingService {
    static async validatePublishingReadiness(movieId) {
        const movieRes = await pool_1.Database.query(`SELECT * FROM movies WHERE id = $1`, [movieId]);
        if (movieRes.rowCount === 0) {
            throw new errors_1.NotFoundError('Movie not found');
        }
        const movie = movieRes.rows[0];
        // Must be in READY, SCHEDULED, or UNPUBLISHED state
        if (movie.status !== enums_1.MovieStatus.READY &&
            movie.status !== enums_1.MovieStatus.SCHEDULED &&
            movie.status !== enums_1.MovieStatus.UNPUBLISHED) {
            throw new errors_1.UnprocessableEntityError(`Cannot publish movie in '${movie.status}' status. Video processing must be completed and status must be READY.`);
        }
        // Must have video renditions
        const renditionsRes = await pool_1.Database.query(`SELECT COUNT(*) as count 
       FROM video_renditions vr
       JOIN video_files vf ON vr.video_file_id = vf.id
       WHERE vf.movie_id = $1`, [movieId]);
        const renditionCount = parseInt(renditionsRes.rows[0].count, 10);
        if (renditionCount === 0) {
            throw new errors_1.UnprocessableEntityError('Cannot publish movie: No encoded video renditions found.');
        }
        return movie;
    }
    static async publishNow(adminId, movieId, ipAddress, userAgent) {
        const movie = await this.validatePublishingReadiness(movieId);
        await pool_1.Database.query(`UPDATE movies 
       SET status = $1, published_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2`, [enums_1.MovieStatus.LIVE, movieId]);
        await audit_service_1.AuditService.log({
            adminId,
            action: enums_1.AuditAction.MOVIE_PUBLISH_IMMEDIATE,
            entityType: enums_1.AuditEntityType.MOVIE,
            entityId: movieId,
            ipAddress,
            userAgent,
            payloadBefore: { status: movie.status },
            payloadAfter: { status: enums_1.MovieStatus.LIVE, publishedAt: new Date().toISOString() },
        });
        return { movieId, status: enums_1.MovieStatus.LIVE, message: 'Movie published immediately' };
    }
    static async schedulePublish(adminId, movieId, scheduledAt, ipAddress, userAgent) {
        const movie = await this.validatePublishingReadiness(movieId);
        if (new Date(scheduledAt) <= new Date()) {
            throw new errors_1.UnprocessableEntityError('Scheduled publishing date must be in the future');
        }
        await pool_1.Database.query(`UPDATE movies 
       SET status = $1, scheduled_at = $2, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $3`, [enums_1.MovieStatus.SCHEDULED, scheduledAt, movieId]);
        await audit_service_1.AuditService.log({
            adminId,
            action: enums_1.AuditAction.MOVIE_PUBLISH_SCHEDULE,
            entityType: enums_1.AuditEntityType.MOVIE,
            entityId: movieId,
            ipAddress,
            userAgent,
            payloadBefore: { status: movie.status },
            payloadAfter: { status: enums_1.MovieStatus.SCHEDULED, scheduledAt },
        });
        return { movieId, status: enums_1.MovieStatus.SCHEDULED, scheduledAt, message: 'Movie scheduled for publishing' };
    }
    static async unpublishNow(adminId, movieId, reason, ipAddress, userAgent) {
        const movieRes = await pool_1.Database.query(`SELECT * FROM movies WHERE id = $1`, [movieId]);
        if (movieRes.rowCount === 0) {
            throw new errors_1.NotFoundError('Movie not found');
        }
        const movie = movieRes.rows[0];
        // Transition status to UNPUBLISHED
        await pool_1.Database.query(`UPDATE movies 
       SET status = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2`, [enums_1.MovieStatus.UNPUBLISHED, movieId]);
        // Immediately revoke all active playback sessions for this movie
        await pool_1.Database.query(`UPDATE playback_sessions 
       SET status = $1 
       WHERE movie_id = $2 AND status = $3`, [enums_1.PlaybackSessionStatus.REVOKED, movieId, enums_1.PlaybackSessionStatus.ACTIVE]);
        await audit_service_1.AuditService.log({
            adminId,
            action: enums_1.AuditAction.MOVIE_UNPUBLISH,
            entityType: enums_1.AuditEntityType.MOVIE,
            entityId: movieId,
            ipAddress,
            userAgent,
            payloadBefore: { status: movie.status },
            payloadAfter: { status: enums_1.MovieStatus.UNPUBLISHED, reason },
        });
        return { movieId, status: enums_1.MovieStatus.UNPUBLISHED, message: 'Movie unpublished and active sessions revoked' };
    }
    static async archiveMovie(adminId, movieId, ipAddress, userAgent) {
        const movieRes = await pool_1.Database.query(`SELECT * FROM movies WHERE id = $1`, [movieId]);
        if (movieRes.rowCount === 0) {
            throw new errors_1.NotFoundError('Movie not found');
        }
        const movie = movieRes.rows[0];
        await pool_1.Database.query(`UPDATE movies SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`, [enums_1.MovieStatus.ARCHIVED, movieId]);
        // Revoke any remaining active sessions
        await pool_1.Database.query(`UPDATE playback_sessions SET status = $1 WHERE movie_id = $2 AND status = $3`, [enums_1.PlaybackSessionStatus.REVOKED, movieId, enums_1.PlaybackSessionStatus.ACTIVE]);
        await audit_service_1.AuditService.log({
            adminId,
            action: enums_1.AuditAction.MOVIE_ARCHIVE,
            entityType: enums_1.AuditEntityType.MOVIE,
            entityId: movieId,
            ipAddress,
            userAgent,
            payloadBefore: { status: movie.status },
            payloadAfter: { status: enums_1.MovieStatus.ARCHIVED },
        });
        return { movieId, status: enums_1.MovieStatus.ARCHIVED, message: 'Movie archived' };
    }
    static async restoreMovie(adminId, movieId, ipAddress, userAgent) {
        const movieRes = await pool_1.Database.query(`SELECT * FROM movies WHERE id = $1`, [movieId]);
        if (movieRes.rowCount === 0) {
            throw new errors_1.NotFoundError('Movie not found');
        }
        const movie = movieRes.rows[0];
        if (movie.status !== enums_1.MovieStatus.ARCHIVED) {
            throw new errors_1.UnprocessableEntityError(`Movie is in '${movie.status}' status, cannot restore from archive`);
        }
        await pool_1.Database.query(`UPDATE movies SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`, [enums_1.MovieStatus.UNPUBLISHED, movieId]);
        await audit_service_1.AuditService.log({
            adminId,
            action: enums_1.AuditAction.MOVIE_RESTORE,
            entityType: enums_1.AuditEntityType.MOVIE,
            entityId: movieId,
            ipAddress,
            userAgent,
            payloadBefore: { status: enums_1.MovieStatus.ARCHIVED },
            payloadAfter: { status: enums_1.MovieStatus.UNPUBLISHED },
        });
        return { movieId, status: enums_1.MovieStatus.UNPUBLISHED, message: 'Movie restored from archive to unpublished' };
    }
    // Automatic publishing cron tick
    static async runScheduledPublishingCron() {
        const res = await pool_1.Database.query(`UPDATE movies
       SET status = $1, published_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE status = $2 AND scheduled_at <= CURRENT_TIMESTAMP
       RETURNING id, title`, [enums_1.MovieStatus.LIVE, enums_1.MovieStatus.SCHEDULED]);
        if (res.rowCount && res.rowCount > 0) {
            for (const row of res.rows) {
                logger_1.logger.info(`[SCHEDULER] Automatically published scheduled movie '${row.title}' (${row.id})`);
            }
        }
        return res.rowCount || 0;
    }
}
exports.PublishingService = PublishingService;
//# sourceMappingURL=publishing.service.js.map