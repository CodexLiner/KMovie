"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlaybackService = void 0;
const pool_1 = require("../../database/pool");
const storage_service_1 = require("../storage/storage.service");
const crypto_1 = require("../../core/crypto");
const config_1 = require("../../config");
const errors_1 = require("../../core/errors");
const logger_1 = require("../../core/logger");
const enums_1 = require("../../core/enums");
class PlaybackService {
    static async createSession(userId, movieId, deviceId, ipAddress, userAgent) {
        // 1. Verify Movie exists and is LIVE
        const movieRes = await pool_1.Database.query(`SELECT * FROM movies WHERE id = $1`, [movieId]);
        if (movieRes.rowCount === 0) {
            throw new errors_1.NotFoundError('Movie not found');
        }
        const movie = movieRes.rows[0];
        if (movie.status !== enums_1.MovieStatus.LIVE) {
            throw new errors_1.ForbiddenError('This title is currently not available for streaming');
        }
        // 2. Validate Entitlement / Premium Access
        const userRes = await pool_1.Database.query(`SELECT * FROM users WHERE id = $1`, [userId]);
        if (userRes.rowCount === 0) {
            throw new errors_1.UnauthorizedError('User account not found');
        }
        const user = userRes.rows[0];
        if (user.status === enums_1.UserStatus.SUSPENDED) {
            throw new errors_1.ForbiddenError('Account is suspended');
        }
        if (movie.is_premium && !user.is_premium) {
            throw new errors_1.ForbiddenError('A premium subscription is required to watch this movie');
        }
        // 3. Concurrency Limits Check
        const heartbeatThreshold = new Date(Date.now() - config_1.config.playback.heartbeatTimeoutSeconds * 1000);
        const activeSessionsRes = await pool_1.Database.query(`SELECT * FROM playback_sessions 
       WHERE user_id = $1 AND status = $2 AND last_heartbeat_at >= $3
       ORDER BY last_heartbeat_at ASC`, [userId, enums_1.PlaybackSessionStatus.ACTIVE, heartbeatThreshold]);
        const activeSessions = activeSessionsRes.rows;
        const maxAllowed = user.max_concurrent_streams || config_1.config.playback.maxConcurrentStreams;
        // Check if the current device already owns an active session (reuse or replace)
        const existingDeviceSession = activeSessions.find((s) => s.device_id === deviceId);
        if (!existingDeviceSession && activeSessions.length >= maxAllowed) {
            // Auto-terminate the oldest idle session to provide seamless UX across user devices
            const oldestSession = activeSessions[0];
            await pool_1.Database.query(`UPDATE playback_sessions SET status = $1 WHERE id = $2`, [enums_1.PlaybackSessionStatus.REVOKED, oldestSession.id]);
            logger_1.logger.info(`Terminated oldest session ${oldestSession.id} due to concurrent stream limit`);
        }
        // 4. Retrieve resume position from watch history
        const historyRes = await pool_1.Database.query(`SELECT last_position_seconds FROM watch_history WHERE user_id = $1 AND movie_id = $2`, [userId, movieId]);
        const resumePositionSeconds = historyRes.rowCount && historyRes.rowCount > 0 ? historyRes.rows[0].last_position_seconds : 0;
        // 5. Generate Session Token & Record Session
        const sessionToken = `pst_${crypto_1.CryptoUtil.generateRandomToken(24)}`;
        const sessionExpiresAt = new Date(Date.now() + 4 * 60 * 60 * 1000); // 4-hour max session TTL
        await pool_1.Database.query(`INSERT INTO playback_sessions 
        (session_token, user_id, movie_id, device_id, ip_address, user_agent, 
         status, current_position_seconds, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`, [
            sessionToken,
            userId,
            movieId,
            deviceId,
            ipAddress,
            userAgent || null,
            enums_1.PlaybackSessionStatus.ACTIVE,
            resumePositionSeconds,
            sessionExpiresAt,
        ]);
        return {
            sessionToken,
            movieId,
            title: movie.title,
            streamUrl: `/api/v1/playback/stream/${sessionToken}/master.m3u8`,
            expiresAt: sessionExpiresAt,
            resumePositionSeconds,
        };
    }
    static async createAdminPreviewSession(adminId, movieId, deviceId = 'admin_console', ipAddress = '127.0.0.1', userAgent) {
        const movieRes = await pool_1.Database.query(`SELECT * FROM movies WHERE id = $1`, [movieId]);
        if (movieRes.rowCount === 0) {
            throw new errors_1.NotFoundError('Movie not found');
        }
        const movie = movieRes.rows[0];
        const adminRes = await pool_1.Database.query(`SELECT * FROM administrators WHERE id = $1`, [adminId]);
        if (adminRes.rowCount === 0) {
            throw new errors_1.UnauthorizedError('Administrator account not found');
        }
        // Check if renditions exist for this movie
        const renditionsRes = await pool_1.Database.query(`SELECT r.id, r.resolution_label FROM video_renditions r
       JOIN video_files vf ON r.video_file_id = vf.id
       WHERE vf.movie_id = $1 LIMIT 1`, [movieId]);
        if (renditionsRes.rowCount === 0) {
            throw new errors_1.ConflictError('No processed video renditions found for this title. Please upload and transcode video before previewing.');
        }
        const userRes = await pool_1.Database.query(`SELECT id FROM users LIMIT 1`);
        let previewUserId = userRes.rowCount ? userRes.rows[0].id : null;
        if (!previewUserId) {
            // Auto-provision a system preview user so admin previews never fail even on empty DB
            const sysUser = await pool_1.Database.query(`INSERT INTO users (email, password_hash, full_name, is_premium, status)
         VALUES ('system_preview@kmovie.internal', 'SYSTEM_PREVIEW_USER_NO_LOGIN', 'System Preview Viewer', TRUE, 'ACTIVE')
         ON CONFLICT (email) DO UPDATE SET is_premium = TRUE
         RETURNING id`);
            previewUserId = sysUser.rows[0].id;
        }
        const sessionToken = `pst_adm_${crypto_1.CryptoUtil.generateRandomToken(24)}`;
        const sessionExpiresAt = new Date(Date.now() + 4 * 60 * 60 * 1000); // 4-hour preview session
        await pool_1.Database.query(`INSERT INTO playback_sessions 
        (session_token, user_id, movie_id, device_id, ip_address, user_agent, 
         status, current_position_seconds, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`, [
            sessionToken,
            previewUserId,
            movieId,
            deviceId,
            ipAddress,
            userAgent || null,
            enums_1.PlaybackSessionStatus.ACTIVE,
            0,
            sessionExpiresAt,
        ]);
        return {
            sessionToken,
            movieId: movie.id,
            title: movie.title,
            streamUrl: `/api/v1/playback/stream/${sessionToken}/master.m3u8`,
            expiresAt: sessionExpiresAt,
            isPreview: true,
            movieStatus: movie.status,
        };
    }
    static async validateActiveSession(sessionToken, ipAddress) {
        const res = await pool_1.Database.query(`SELECT ps.*, m.status as movie_status, u.status as user_status, a.id as admin_id
       FROM playback_sessions ps
       JOIN movies m ON ps.movie_id = m.id
       LEFT JOIN users u ON ps.user_id = u.id
       LEFT JOIN administrators a ON ps.user_id = a.id
       WHERE ps.session_token = $1`, [sessionToken]);
        if (res.rowCount === 0) {
            throw new errors_1.UnauthorizedError('Invalid playback session');
        }
        const session = res.rows[0];
        if (session.status !== enums_1.PlaybackSessionStatus.ACTIVE) {
            throw new errors_1.ForbiddenError(`Playback session is ${session.status.toLowerCase()}`);
        }
        if (new Date(session.expires_at) < new Date()) {
            await pool_1.Database.query(`UPDATE playback_sessions SET status = $1 WHERE id = $2`, [enums_1.PlaybackSessionStatus.EXPIRED, session.id]);
            throw new errors_1.ForbiddenError('Playback session has expired');
        }
        const isPreview = sessionToken.startsWith('pst_adm_') || session.admin_id != null;
        if (!isPreview && session.movie_status !== enums_1.MovieStatus.LIVE) {
            await pool_1.Database.query(`UPDATE playback_sessions SET status = $1 WHERE id = $2`, [enums_1.PlaybackSessionStatus.REVOKED, session.id]);
            throw new errors_1.ForbiddenError('Movie has been unpublished');
        }
        if (session.user_status === enums_1.UserStatus.SUSPENDED) {
            throw new errors_1.ForbiddenError('User account suspended');
        }
        return session;
    }
    // Generate RFC 8216 WebVTT Subtitle Media Playlist
    static async getSubtitlePlaylist(sessionToken, subtitleId, ipAddress) {
        const session = await this.validateActiveSession(sessionToken, ipAddress);
        const subRes = await pool_1.Database.query(`SELECT s.*, COALESCE(vf.duration_seconds, m.runtime_minutes * 60, 120) as duration_seconds
       FROM subtitles s
       JOIN movies m ON s.movie_id = m.id
       LEFT JOIN video_files vf ON vf.movie_id = m.id
       WHERE s.id = $1 AND s.movie_id = $2
       LIMIT 1`, [subtitleId, session.movie_id]);
        if (subRes.rowCount === 0) {
            throw new errors_1.NotFoundError('Subtitle track not found');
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
    // Rewrite master.m3u8 to inject session token into variant playlist URIs and attach subtitles
    static async getMasterPlaylist(sessionToken, ipAddress) {
        const session = await this.validateActiveSession(sessionToken, ipAddress);
        const masterStorageKey = `hls/${session.movie_id}/master.m3u8`;
        if (!(await storage_service_1.StorageService.fileExists(masterStorageKey))) {
            throw new errors_1.NotFoundError('Master playlist not found in storage');
        }
        const rawMasterBuffer = await storage_service_1.StorageService.readFile(masterStorageKey);
        const rawMaster = rawMasterBuffer.toString('utf-8');
        // Query active subtitles for this movie
        const subsRes = await pool_1.Database.query(`SELECT id, language_code, label, storage_key, is_default FROM subtitles WHERE movie_id = $1 ORDER BY is_default DESC, label ASC`, [session.movie_id]);
        // Query active audio tracks for this movie
        const audioRes = await pool_1.Database.query(`SELECT id, language_code, label, audio_codec, channels, storage_key, is_default FROM audio_tracks WHERE movie_id = $1 ORDER BY is_default DESC, label ASC`, [session.movie_id]);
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
        const rewritten = [];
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
            }
            else if (trimmed && !trimmed.startsWith('#')) {
                line = `/api/v1/playback/stream/${sessionToken}/${trimmed}`;
            }
            rewritten.push(line);
        }
        return rewritten.join('\n');
    }
    // Rewrite variant playlist to inject authenticated Key URL and relative segments
    static async getVariantPlaylist(sessionToken, renditionLabel, ipAddress) {
        const session = await this.validateActiveSession(sessionToken, ipAddress);
        const variantStorageKey = `hls/${session.movie_id}/${renditionLabel}/index.m3u8`;
        if (!(await storage_service_1.StorageService.fileExists(variantStorageKey))) {
            throw new errors_1.NotFoundError(`Variant playlist for ${renditionLabel} not found`);
        }
        // Lookup rendition key ID
        const rendRes = await pool_1.Database.query(`SELECT vr.key_id 
       FROM video_renditions vr
       JOIN video_files vf ON vr.video_file_id = vf.id
       WHERE vf.movie_id = $1 AND vr.resolution_label = $2
       ORDER BY vf.created_at DESC LIMIT 1`, [session.movie_id, renditionLabel]);
        const keyId = rendRes.rowCount && rendRes.rowCount > 0 ? rendRes.rows[0].key_id : 'default';
        const rawVariantBuffer = await storage_service_1.StorageService.readFile(variantStorageKey);
        const rawVariant = rawVariantBuffer.toString('utf-8');
        const lines = rawVariant.split('\n');
        const rewritten = lines.map((line) => {
            const trimmed = line.trim();
            if (trimmed.startsWith('#EXT-X-KEY')) {
                return trimmed.replace(/URI="[^"]+"/, `URI="/api/v1/playback/keys/${keyId}?token=${sessionToken}"`);
            }
            if (!trimmed || trimmed.startsWith('#'))
                return line;
            return `/api/v1/playback/stream/${sessionToken}/${renditionLabel}/${trimmed}`;
        });
        return rewritten.join('\n');
    }
    // Deliver AES-128 Encryption Key
    static async deliverEncryptionKey(keyId, sessionToken, clientIp) {
        const session = await this.validateActiveSession(sessionToken, clientIp);
        const rendRes = await pool_1.Database.query(`SELECT vr.encryption_key_encrypted, vf.movie_id
       FROM video_renditions vr
       JOIN video_files vf ON vr.video_file_id = vf.id
       WHERE vr.key_id = $1`, [keyId]);
        if (rendRes.rowCount === 0) {
            throw new errors_1.NotFoundError('Encryption key descriptor not found');
        }
        const { encryption_key_encrypted, movie_id } = rendRes.rows[0];
        if (movie_id !== session.movie_id) {
            throw new errors_1.ForbiddenError('Unauthorized key request for this media session');
        }
        if (!encryption_key_encrypted) {
            throw new errors_1.NotFoundError('Key is not encrypted or missing');
        }
        // Decrypt key using Master KMS Key
        const rawKey = crypto_1.CryptoUtil.decryptWithMasterKey(encryption_key_encrypted);
        return rawKey;
    }
    // Heartbeat & Watch Progress Synchronization
    static async processHeartbeat(sessionToken, currentPositionSeconds, durationDeltaSeconds) {
        const session = await this.validateActiveSession(sessionToken);
        // Update session
        await pool_1.Database.query(`UPDATE playback_sessions 
       SET last_heartbeat_at = CURRENT_TIMESTAMP,
           current_position_seconds = $1,
           duration_watched_seconds = duration_watched_seconds + $2
       WHERE id = $3`, [currentPositionSeconds, Math.max(0, durationDeltaSeconds), session.id]);
        const isPreview = sessionToken.startsWith('pst_adm_') || session.admin_id != null;
        // Synchronize user watch history ("Continue Watching") only for real consumer sessions
        if (!isPreview && session.user_id) {
            await pool_1.Database.query(`INSERT INTO watch_history (user_id, movie_id, last_position_seconds, total_duration_seconds, updated_at)
         VALUES ($1, $2, $3, 0, CURRENT_TIMESTAMP)
         ON CONFLICT (user_id, movie_id) 
         DO UPDATE SET last_position_seconds = $3, updated_at = CURRENT_TIMESTAMP`, [session.user_id, session.movie_id, currentPositionSeconds]);
        }
        return { sessionToken, status: 'HEARTBEAT_ACK', position: currentPositionSeconds };
    }
    // Terminate Playback Session
    static async terminateSession(sessionToken) {
        await pool_1.Database.query(`UPDATE playback_sessions SET status = $1 WHERE session_token = $2`, [enums_1.PlaybackSessionStatus.TERMINATED, sessionToken]);
        return { message: 'Playback session ended' };
    }
}
exports.PlaybackService = PlaybackService;
//# sourceMappingURL=playback.service.js.map