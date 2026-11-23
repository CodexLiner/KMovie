import { Database } from '../../database/pool';
import { NotFoundError, UnprocessableEntityError } from '../../core/errors';
import { AuditService } from '../audit/audit.service';
import { logger } from '../../core/logger';

export class PublishingService {
  private static async validatePublishingReadiness(movieId: string) {
    const movieRes = await Database.query(`SELECT * FROM movies WHERE id = $1`, [movieId]);
    if (movieRes.rowCount === 0) {
      throw new NotFoundError('Movie not found');
    }
    const movie = movieRes.rows[0];

    // Must be in READY state
    if (movie.status !== 'READY' && movie.status !== 'SCHEDULED' && movie.status !== 'UNPUBLISHED') {
      throw new UnprocessableEntityError(
        `Cannot publish movie in '${movie.status}' status. Video processing must be completed and status must be READY.`
      );
    }

    // Must have video renditions
    const renditionsRes = await Database.query(
      `SELECT COUNT(*) as count 
       FROM video_renditions vr
       JOIN video_files vf ON vr.video_file_id = vf.id
       WHERE vf.movie_id = $1`,
      [movieId]
    );

    const renditionCount = parseInt(renditionsRes.rows[0].count, 10);
    if (renditionCount === 0) {
      throw new UnprocessableEntityError('Cannot publish movie: No encoded video renditions found.');
    }

    return movie;
  }

  static async publishNow(
    adminId: string,
    movieId: string,
    ipAddress: string,
    userAgent?: string
  ) {
    const movie = await this.validatePublishingReadiness(movieId);

    await Database.query(
      `UPDATE movies 
       SET status = 'LIVE', published_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $1`,
      [movieId]
    );

    await AuditService.log({
      adminId,
      action: 'MOVIE_PUBLISH_IMMEDIATE',
      entityType: 'MOVIE',
      entityId: movieId,
      ipAddress,
      userAgent,
      payloadBefore: { status: movie.status },
      payloadAfter: { status: 'LIVE', publishedAt: new Date().toISOString() },
    });

    return { movieId, status: 'LIVE', message: 'Movie published immediately' };
  }

  static async schedulePublish(
    adminId: string,
    movieId: string,
    scheduledAt: Date,
    ipAddress: string,
    userAgent?: string
  ) {
    const movie = await this.validatePublishingReadiness(movieId);

    if (new Date(scheduledAt) <= new Date()) {
      throw new UnprocessableEntityError('Scheduled publishing date must be in the future');
    }

    await Database.query(
      `UPDATE movies 
       SET status = 'SCHEDULED', scheduled_at = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2`,
      [scheduledAt, movieId]
    );

    await AuditService.log({
      adminId,
      action: 'MOVIE_PUBLISH_SCHEDULE',
      entityType: 'MOVIE',
      entityId: movieId,
      ipAddress,
      userAgent,
      payloadBefore: { status: movie.status },
      payloadAfter: { status: 'SCHEDULED', scheduledAt },
    });

    return { movieId, status: 'SCHEDULED', scheduledAt, message: 'Movie scheduled for publishing' };
  }

  static async unpublishNow(
    adminId: string,
    movieId: string,
    reason: string | undefined,
    ipAddress: string,
    userAgent?: string
  ) {
    const movieRes = await Database.query(`SELECT * FROM movies WHERE id = $1`, [movieId]);
    if (movieRes.rowCount === 0) {
      throw new NotFoundError('Movie not found');
    }
    const movie = movieRes.rows[0];

    // Transition status to UNPUBLISHED
    await Database.query(
      `UPDATE movies 
       SET status = 'UNPUBLISHED', updated_at = CURRENT_TIMESTAMP 
       WHERE id = $1`,
      [movieId]
    );

    // Immediately revoke all active playback sessions for this movie
    await Database.query(
      `UPDATE playback_sessions 
       SET status = 'REVOKED' 
       WHERE movie_id = $1 AND status = 'ACTIVE'`,
      [movieId]
    );

    await AuditService.log({
      adminId,
      action: 'MOVIE_UNPUBLISH',
      entityType: 'MOVIE',
      entityId: movieId,
      ipAddress,
      userAgent,
      payloadBefore: { status: movie.status },
      payloadAfter: { status: 'UNPUBLISHED', reason },
    });

    return { movieId, status: 'UNPUBLISHED', message: 'Movie unpublished and active sessions revoked' };
  }

  static async archiveMovie(
    adminId: string,
    movieId: string,
    ipAddress: string,
    userAgent?: string
  ) {
    const movieRes = await Database.query(`SELECT * FROM movies WHERE id = $1`, [movieId]);
    if (movieRes.rowCount === 0) {
      throw new NotFoundError('Movie not found');
    }
    const movie = movieRes.rows[0];

    await Database.query(
      `UPDATE movies SET status = 'ARCHIVED', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [movieId]
    );

    // Revoke any remaining active sessions
    await Database.query(
      `UPDATE playback_sessions SET status = 'REVOKED' WHERE movie_id = $1 AND status = 'ACTIVE'`,
      [movieId]
    );

    await AuditService.log({
      adminId,
      action: 'MOVIE_ARCHIVE',
      entityType: 'MOVIE',
      entityId: movieId,
      ipAddress,
      userAgent,
      payloadBefore: { status: movie.status },
      payloadAfter: { status: 'ARCHIVED' },
    });

    return { movieId, status: 'ARCHIVED', message: 'Movie archived' };
  }

  static async restoreMovie(
    adminId: string,
    movieId: string,
    ipAddress: string,
    userAgent?: string
  ) {
    const movieRes = await Database.query(`SELECT * FROM movies WHERE id = $1`, [movieId]);
    if (movieRes.rowCount === 0) {
      throw new NotFoundError('Movie not found');
    }
    const movie = movieRes.rows[0];

    if (movie.status !== 'ARCHIVED') {
      throw new UnprocessableEntityError(`Movie is in '${movie.status}' status, cannot restore from archive`);
    }

    await Database.query(
      `UPDATE movies SET status = 'UNPUBLISHED', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [movieId]
    );

    await AuditService.log({
      adminId,
      action: 'MOVIE_RESTORE',
      entityType: 'MOVIE',
      entityId: movieId,
      ipAddress,
      userAgent,
      payloadBefore: { status: 'ARCHIVED' },
      payloadAfter: { status: 'UNPUBLISHED' },
    });

    return { movieId, status: 'UNPUBLISHED', message: 'Movie restored from archive to unpublished' };
  }

  // Automatic publishing cron tick
  static async runScheduledPublishingCron(): Promise<number> {
    const res = await Database.query(
      `UPDATE movies
       SET status = 'LIVE', published_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE status = 'SCHEDULED' AND scheduled_at <= CURRENT_TIMESTAMP
       RETURNING id, title`
    );

    if (res.rowCount && res.rowCount > 0) {
      for (const row of res.rows) {
        logger.info(`[SCHEDULER] Automatically published scheduled movie '${row.title}' (${row.id})`);
      }
    }
    return res.rowCount || 0;
  }
}

