import { Database } from '../../database/pool';
import { StorageService } from '../storage/storage.service';
import { CryptoUtil } from '../../core/crypto';
import { config } from '../../config';
import {
  NotFoundError,
  ForbiddenError,
  UnauthorizedError,
  StreamLimitError,
  ConflictError,
} from '../../core/errors';
import { logger } from '../../core/logger';
import { MovieStatus, UserStatus, PlaybackSessionStatus } from '../../core/enums';
import { AdsService } from '../ads/ads.service';

export class PlaybackService {
  static async createSession(
    userId: string,
    movieId: string,
    deviceId: string,
    ipAddress: string,
    userAgent?: string,
    episodeId?: string
  ) {
    // 1. Verify Movie exists and is LIVE
    const movieRes = await Database.query(`SELECT * FROM movies WHERE id = $1`, [movieId]);
    if (movieRes.rowCount === 0) {
      throw new NotFoundError('Movie not found');
    }
    const movie = movieRes.rows[0];

    if (movie.status !== MovieStatus.LIVE) {
      throw new ForbiddenError('This title is currently not available for streaming');
    }

    // 2. Validate Entitlement / Premium Access
    const userRes = await Database.query(`SELECT * FROM users WHERE id = $1`, [userId]);
    if (userRes.rowCount === 0) {
      throw new UnauthorizedError('User account not found');
    }
    const user = userRes.rows[0];

    if (user.status === UserStatus.SUSPENDED) {
      throw new ForbiddenError('Account is suspended');
    }

    if (movie.is_premium && !user.is_premium) {
      throw new ForbiddenError('A premium subscription is required to watch this movie');
    }

    // 3. Concurrency Limits Check
    const heartbeatThreshold = new Date(Date.now() - config.playback.heartbeatTimeoutSeconds * 1000);
    const activeSessionsRes = await Database.query(
      `SELECT * FROM playback_sessions 
       WHERE user_id = $1 AND status = $2 AND last_heartbeat_at >= $3
       ORDER BY last_heartbeat_at ASC`,
      [userId, PlaybackSessionStatus.ACTIVE, heartbeatThreshold]
    );

    const activeSessions = activeSessionsRes.rows;
    const maxAllowed = user.max_concurrent_streams || config.playback.maxConcurrentStreams;

    // Check if the current device already owns an active session (reuse or replace)
    const existingDeviceSession = activeSessions.find((s) => s.device_id === deviceId);

    if (!existingDeviceSession && activeSessions.length >= maxAllowed) {
      // Auto-terminate the oldest idle session to provide seamless UX across user devices
      const oldestSession = activeSessions[0];
      await Database.query(
        `UPDATE playback_sessions SET status = $1 WHERE id = $2`,
        [PlaybackSessionStatus.REVOKED, oldestSession.id]
      );
      logger.info(`Terminated oldest session ${oldestSession.id} due to concurrent stream limit`);
    }

    // 4. Retrieve watch history (including last-watched episode_id for Series)
    const historyRes = await Database.query(
      `SELECT last_position_seconds, episode_id FROM watch_history WHERE user_id = $1 AND movie_id = $2`,
      [userId, movieId]
    );
    const historyRow = historyRes.rowCount && historyRes.rowCount > 0 ? historyRes.rows[0] : null;

    // 5. Resolve Episode if Series (explicit episodeId -> last watched episode -> S01 E01)
    let resolvedEpisodeId: string | null = null;
    let resolvedEpisodeTitle: string | null = null;
    if (movie.content_type === 'SERIES') {
      const targetEpId = episodeId || historyRow?.episode_id || null;
      const epRes = targetEpId
        ? await Database.query(
            `SELECT id, title, episode_number FROM episodes WHERE id = $1 AND series_id = $2`,
            [targetEpId, movieId]
          )
        : null;

      if (epRes && epRes.rowCount && epRes.rowCount > 0) {
        resolvedEpisodeId = epRes.rows[0].id;
        resolvedEpisodeTitle = `E${String(epRes.rows[0].episode_number).padStart(2, '0')}: ${epRes.rows[0].title}`;
      } else if (episodeId) {
        throw new NotFoundError('Episode not found for this series');
      } else {
        const firstEpRes = await Database.query(
          `SELECT e.id, e.title, e.episode_number
           FROM episodes e
           JOIN seasons s ON e.season_id = s.id
           WHERE e.series_id = $1 AND e.status = 'LIVE'
           ORDER BY s.season_number ASC, e.episode_number ASC
           LIMIT 1`,
          [movieId]
        );
        if (firstEpRes.rowCount && firstEpRes.rowCount > 0) {
          resolvedEpisodeId = firstEpRes.rows[0].id;
          resolvedEpisodeTitle = `E${String(firstEpRes.rows[0].episode_number).padStart(2, '0')}: ${firstEpRes.rows[0].title}`;
        }
      }
    }

    // Only apply resumePositionSeconds if it matches the resolved episode (or movie)
    const resumePositionSeconds =
      historyRow && (!resolvedEpisodeId || !historyRow.episode_id || historyRow.episode_id === resolvedEpisodeId)
        ? historyRow.last_position_seconds || 0
        : 0;

    // 6. Generate Session Token & Record Session
    const sessionToken = `pst_${CryptoUtil.generateRandomToken(24)}`;
    const sessionExpiresAt = new Date(Date.now() + 4 * 60 * 60 * 1000); // 4-hour max session TTL

    await Database.query(
      `INSERT INTO playback_sessions 
        (session_token, user_id, movie_id, episode_id, device_id, ip_address, user_agent, 
         status, current_position_seconds, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        sessionToken,
        userId,
        movieId,
        resolvedEpisodeId,
        deviceId,
        ipAddress,
        userAgent || null,
        PlaybackSessionStatus.ACTIVE,
        resumePositionSeconds,
        sessionExpiresAt,
      ]
    );

    const adConfig = await AdsService.getPlaybackAdConfig(Boolean(user.is_premium));

    return {
      sessionToken,
      movieId,
      episodeId: resolvedEpisodeId,
      episodeTitle: resolvedEpisodeTitle,
      contentType: movie.content_type || 'MOVIE',
      title: movie.title,
      streamUrl: `/api/v1/playback/stream/${sessionToken}/master.m3u8`,
      adTagUrl: adConfig.adTagUrl,
      adConfig,
      expiresAt: sessionExpiresAt,
      resumePositionSeconds,
    };
  }

  static async createAdminPreviewSession(
    adminId: string,
    movieId: string,
    deviceId: string = 'admin_console',
    ipAddress: string = '127.0.0.1',
    userAgent?: string,
    episodeId?: string
  ) {
    const movieRes = await Database.query(`SELECT * FROM movies WHERE id = $1`, [movieId]);
    if (movieRes.rowCount === 0) {
      throw new NotFoundError('Movie not found');
    }
    const movie = movieRes.rows[0];

    const adminRes = await Database.query(`SELECT * FROM administrators WHERE id = $1`, [adminId]);
    if (adminRes.rowCount === 0) {
      throw new UnauthorizedError('Administrator account not found');
    }

    // Check if renditions exist for this movie
    const renditionsRes = await Database.query(
      `SELECT r.id, r.resolution_label FROM video_renditions r
       JOIN video_files vf ON r.video_file_id = vf.id
       WHERE vf.movie_id = $1 LIMIT 1`,
      [movieId]
    );

    if (renditionsRes.rowCount === 0) {
      throw new ConflictError(
        'No processed video renditions found for this title. Please upload and transcode video before previewing.'
      );
    }

    const userRes = await Database.query(`SELECT id FROM users LIMIT 1`);
    let previewUserId = userRes.rowCount ? userRes.rows[0].id : null;
    if (!previewUserId) {
      // Auto-provision a system preview user so admin previews never fail even on empty DB
      const sysUser = await Database.query(
        `INSERT INTO users (email, password_hash, full_name, is_premium, status)
         VALUES ('system_preview@kmovie.internal', 'SYSTEM_PREVIEW_USER_NO_LOGIN', 'System Preview Viewer', TRUE, 'ACTIVE')
         ON CONFLICT (email) DO UPDATE SET is_premium = TRUE
         RETURNING id`
      );
      previewUserId = sysUser.rows[0].id;
    }

    const sessionToken = `pst_adm_${CryptoUtil.generateRandomToken(24)}`;
    const sessionExpiresAt = new Date(Date.now() + 4 * 60 * 60 * 1000); // 4-hour preview session

    await Database.query(
      `INSERT INTO playback_sessions 
        (session_token, user_id, movie_id, episode_id, device_id, ip_address, user_agent, 
         status, current_position_seconds, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        sessionToken,
        previewUserId,
        movieId,
        episodeId || null,
        deviceId,
        ipAddress,
        userAgent || null,
        PlaybackSessionStatus.ACTIVE,
        0,
        sessionExpiresAt,
      ]
    );

    return {
      sessionToken,
      movieId: movie.id,
      episodeId: episodeId || null,
      title: movie.title,
      streamUrl: `/api/v1/playback/stream/${sessionToken}/master.m3u8`,
      expiresAt: sessionExpiresAt,
      isPreview: true,
      movieStatus: movie.status,
    };
  }

  static async validateActiveSession(sessionToken: string, ipAddress?: string) {
    const res = await Database.query(
      `SELECT ps.*, m.status as movie_status, u.status as user_status, a.id as admin_id
       FROM playback_sessions ps
       JOIN movies m ON ps.movie_id = m.id
       LEFT JOIN users u ON ps.user_id = u.id
       LEFT JOIN administrators a ON ps.user_id = a.id
       WHERE ps.session_token = $1`,
      [sessionToken]
    );

    if (res.rowCount === 0) {
      throw new UnauthorizedError('Invalid playback session');
    }

    const session = res.rows[0];

    if (session.status !== PlaybackSessionStatus.ACTIVE) {
      throw new ForbiddenError(`Playback session is ${session.status.toLowerCase()}`);
    }

    if (new Date(session.expires_at) < new Date()) {
      await Database.query(`UPDATE playback_sessions SET status = $1 WHERE id = $2`, [PlaybackSessionStatus.EXPIRED, session.id]);
      throw new ForbiddenError('Playback session has expired');
    }

    const isPreview = sessionToken.startsWith('pst_adm_') || session.admin_id != null;

    if (!isPreview && session.movie_status !== MovieStatus.LIVE) {
      await Database.query(`UPDATE playback_sessions SET status = $1 WHERE id = $2`, [PlaybackSessionStatus.REVOKED, session.id]);
      throw new ForbiddenError('Movie has been unpublished');
    }

    if (session.user_status === UserStatus.SUSPENDED) {
      throw new ForbiddenError('User account suspended');
    }

    return session;
  }

  // Generate RFC 8216 WebVTT Subtitle Media Playlist
  static async getSubtitlePlaylist(
    sessionToken: string,
    subtitleId: string,
    ipAddress: string
  ): Promise<string> {
    const session = await this.validateActiveSession(sessionToken, ipAddress);

    const subRes = await Database.query(
      `SELECT s.*, COALESCE(vf.duration_seconds, m.runtime_minutes * 60, 120) as duration_seconds
       FROM subtitles s
       JOIN movies m ON s.movie_id = m.id
       LEFT JOIN video_files vf ON vf.movie_id = m.id
       WHERE s.id = $1 AND s.movie_id = $2
       LIMIT 1`,
      [subtitleId, session.movie_id]
    );

    if (subRes.rowCount === 0) {
      throw new NotFoundError('Subtitle track not found');
    }

    const sub = subRes.rows[0];
    const duration = Math.max(1, parseInt(sub.duration_seconds || '120', 10));

    return [
      '#EXTM3U',
      '#EXT-X-VERSION:3',
      `#EXT-X-TARGETDURATION:${duration}`,
      '#EXT-X-MEDIA-SEQUENCE:0',
      '#EXT-X-PLAYLIST-TYPE:VOD',
      `#EXTINF:${duration}.000000,`,
      `/api/v1/storage/asset/${sub.storage_key}`,
      '#EXT-X-ENDLIST',
      '',
    ].join('\n');
  }

  static async resolveHlsPrefix(session: any): Promise<string> {
    if (session.episode_id) {
      const epPrefix = `hls/${session.movie_id}/episodes/${session.episode_id}`;
      if (await StorageService.fileExists(`${epPrefix}/master.m3u8`)) {
        return epPrefix;
      }
    }
    return `hls/${session.movie_id}`;
  }

  // Rewrite master.m3u8 to inject session token into variant playlist URIs and attach subtitles
  static async getMasterPlaylist(sessionToken: string, ipAddress: string): Promise<string> {
    const session = await this.validateActiveSession(sessionToken, ipAddress);
    const hlsPrefix = await this.resolveHlsPrefix(session);
    const masterStorageKey = `${hlsPrefix}/master.m3u8`;

    if (!(await StorageService.fileExists(masterStorageKey))) {
      throw new NotFoundError('Master playlist not found in storage');
    }

    const rawMasterBuffer = await StorageService.readFile(masterStorageKey);
    const rawMaster = rawMasterBuffer.toString('utf-8');

    // Query active subtitles for this movie
    const subsRes = await Database.query(
      `SELECT id, language_code, label, storage_key, is_default FROM subtitles WHERE movie_id = $1 ORDER BY is_default DESC, label ASC`,
      [session.movie_id]
    );

    // Query active audio tracks for this movie
    const audioRes = await Database.query(
      `SELECT id, language_code, label, audio_codec, channels, storage_key, is_default FROM audio_tracks WHERE movie_id = $1 ORDER BY is_default DESC, label ASC`,
      [session.movie_id]
    );

    let mediaHeader = '';
    const hasSubs = subsRes.rows.length > 0;
    if (hasSubs) {
      for (const s of subsRes.rows) {
        const subUri = `/api/v1/playback/stream/${sessionToken}/subtitles/${s.id}/index.m3u8`;
        mediaHeader += `#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="subs",NAME="${s.label}",DEFAULT=${s.is_default ? 'YES' : 'NO'},AUTOSELECT=YES,FORCED=NO,LANGUAGE="${s.language_code}",URI="${subUri}"\n`;
      }
    }

    const hasAudio = audioRes.rows.length > 0;
    if (hasAudio) {
      for (const a of audioRes.rows) {
        const match = a.storage_key.match(/(audio_\d+)/);
        const renditionLabel = match ? match[1] : a.storage_key.replace(/^.*\/|\/index\.m3u8$/g, '');
        const audioUri = `/api/v1/playback/stream/${sessionToken}/${renditionLabel}/index.m3u8`;
        mediaHeader += `#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="audio",NAME="${a.label}",DEFAULT=${a.is_default ? 'YES' : 'NO'},AUTOSELECT=YES,LANGUAGE="${a.language_code}",CHANNELS="${a.channels || 2}",URI="${audioUri}"\n`;
      }
    }

    // Rewrite lines like '1080p/index.m3u8' to '/api/v1/playback/stream/{sessionToken}/1080p/index.m3u8'
    const lines = rawMaster.split('\n');
    const rewritten: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];
      const trimmed = line.trim();

      // Skip static or stale media lines from disk since we inject fresh session-bound ones
      if (trimmed.startsWith('#EXT-X-MEDIA:')) {
        continue;
      }

      if (i === 1 && mediaHeader) {
        rewritten.push(line);
        rewritten.push(mediaHeader.trimEnd());
        continue;
      }

      if (trimmed.startsWith('#EXT-X-STREAM-INF:')) {
        if (hasSubs && !trimmed.includes('SUBTITLES=')) {
          line = `${line},SUBTITLES="subs"`;
        }
        if (hasAudio && !trimmed.includes('AUDIO=')) {
          line = `${line},AUDIO="audio"`;
        }
      } else if (trimmed && !trimmed.startsWith('#')) {
        line = `/api/v1/playback/stream/${sessionToken}/${trimmed}`;
      }

      rewritten.push(line);
    }

    return rewritten.join('\n');
  }

  // Rewrite variant playlist to inject authenticated Key URL and relative segments
  static async getVariantPlaylist(
    sessionToken: string,
    renditionLabel: string,
    ipAddress: string
  ): Promise<string> {
    const session = await this.validateActiveSession(sessionToken, ipAddress);
    const hlsPrefix = await this.resolveHlsPrefix(session);
    const variantStorageKey = `${hlsPrefix}/${renditionLabel}/index.m3u8`;

    if (!(await StorageService.fileExists(variantStorageKey))) {
      throw new NotFoundError(`Variant playlist for ${renditionLabel} not found`);
    }

    // Lookup rendition key ID (episode-specific video_file_id if available)
    const rendRes = session.episode_id
      ? await Database.query(
          `SELECT vr.key_id
           FROM video_renditions vr
           JOIN video_files vf ON vr.video_file_id = vf.id
           JOIN episodes e ON e.video_file_id = vf.id
           WHERE e.id = $1 AND vr.resolution_label = $2
           LIMIT 1`,
          [session.episode_id, renditionLabel]
        )
      : await Database.query(
          `SELECT vr.key_id 
           FROM video_renditions vr
           JOIN video_files vf ON vr.video_file_id = vf.id
           WHERE vf.movie_id = $1 AND vr.resolution_label = $2
           ORDER BY vf.created_at DESC LIMIT 1`,
          [session.movie_id, renditionLabel]
        );

    const keyId = rendRes.rowCount && rendRes.rowCount > 0 ? rendRes.rows[0].key_id : 'default';

    const rawVariantBuffer = await StorageService.readFile(variantStorageKey);
    const rawVariant = rawVariantBuffer.toString('utf-8');

    const lines = rawVariant.split('\n');
    const rewritten = lines.map((line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('#EXT-X-KEY')) {
        return trimmed.replace(
          /URI="[^"]+"/,
          `URI="/api/v1/playback/keys/${keyId}?token=${sessionToken}"`
        );
      }
      if (!trimmed || trimmed.startsWith('#')) return line;

      return `/api/v1/playback/stream/${sessionToken}/${renditionLabel}/${trimmed}`;
    });

    return rewritten.join('\n');
  }

  // Deliver AES-128 Encryption Key
  static async deliverEncryptionKey(keyId: string, sessionToken: string, clientIp: string): Promise<Buffer> {
    const session = await this.validateActiveSession(sessionToken, clientIp);

    const rendRes = await Database.query(
      `SELECT vr.encryption_key_encrypted, vf.movie_id
       FROM video_renditions vr
       JOIN video_files vf ON vr.video_file_id = vf.id
       WHERE vr.key_id = $1`,
      [keyId]
    );

    if (rendRes.rowCount === 0) {
      throw new NotFoundError('Encryption key descriptor not found');
    }

    const { encryption_key_encrypted, movie_id } = rendRes.rows[0];

    if (movie_id !== session.movie_id) {
      throw new ForbiddenError('Unauthorized key request for this media session');
    }

    if (!encryption_key_encrypted) {
      throw new NotFoundError('Key is not encrypted or missing');
    }

    // Decrypt key using Master KMS Key
    const rawKey = CryptoUtil.decryptWithMasterKey(encryption_key_encrypted);
    return rawKey;
  }

  // Heartbeat & Watch Progress Synchronization
  static async processHeartbeat(
    sessionToken: string,
    currentPositionSeconds: number,
    durationDeltaSeconds: number
  ) {
    const session = await this.validateActiveSession(sessionToken);

    // Update session
    await Database.query(
      `UPDATE playback_sessions 
       SET last_heartbeat_at = CURRENT_TIMESTAMP,
           current_position_seconds = $1,
           duration_watched_seconds = duration_watched_seconds + $2
       WHERE id = $3`,
      [currentPositionSeconds, Math.max(0, durationDeltaSeconds), session.id]
    );

    const isPreview = sessionToken.startsWith('pst_adm_') || session.admin_id != null;

    // Synchronize user watch history ("Continue Watching") only for real consumer sessions
    let totalDurationSeconds = 0;
    let isCompleted = false;
    if (!isPreview && session.user_id) {
      const durRes = session.episode_id
        ? await Database.query(
            `SELECT COALESCE(
               (SELECT vf.duration_seconds FROM video_files vf WHERE vf.id = e.video_file_id AND vf.duration_seconds > 0),
               e.runtime_minutes * 60,
               m.runtime_minutes * 60,
               0
             ) as total_duration_seconds
             FROM episodes e
             JOIN movies m ON e.series_id = m.id
             WHERE e.id = $1`,
            [session.episode_id]
          )
        : await Database.query(
            `SELECT COALESCE(
               (SELECT MAX(duration_seconds) FROM video_files WHERE movie_id = $1 AND duration_seconds > 0),
               m.runtime_minutes * 60,
               0
             ) as total_duration_seconds
             FROM movies m
             WHERE m.id = $1`,
            [session.movie_id]
          );
      totalDurationSeconds = Number(durRes.rows[0]?.total_duration_seconds || 0);
      const ratio = totalDurationSeconds > 0 ? currentPositionSeconds / totalDurationSeconds : 0;
      isCompleted = totalDurationSeconds > 0 && ratio >= 0.90;

      await Database.query(
        `INSERT INTO watch_history (user_id, movie_id, episode_id, last_position_seconds, total_duration_seconds, completed, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)
         ON CONFLICT (user_id, movie_id) 
         DO UPDATE SET
           episode_id = COALESCE($3, watch_history.episode_id),
           last_position_seconds = $4,
           total_duration_seconds = GREATEST(watch_history.total_duration_seconds, $5),
           completed = $6,
           updated_at = CURRENT_TIMESTAMP`,
        [session.user_id, session.movie_id, session.episode_id || null, currentPositionSeconds, totalDurationSeconds, isCompleted]
      );
    }

    return {
      sessionToken,
      status: 'HEARTBEAT_ACK',
      position: currentPositionSeconds,
      totalDurationSeconds,
      completed: isCompleted,
    };
  }

  // Terminate Playback Session
  static async terminateSession(sessionToken: string) {
    await Database.query(
      `UPDATE playback_sessions SET status = $1 WHERE session_token = $2`,
      [PlaybackSessionStatus.TERMINATED, sessionToken]
    );
    return { message: 'Playback session ended' };
  }
}
