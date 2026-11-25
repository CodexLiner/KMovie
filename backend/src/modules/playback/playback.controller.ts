import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { PlaybackService } from './playback.service';
import { StorageService } from '../storage/storage.service';
import { ResponseUtil } from '../../core/response';
import { validate } from '../../middleware/validation.middleware';
import { authenticate, requireSubscriber, requireAdmin } from '../../middleware/auth.middleware';
import { AdminRole } from '../../core/enums';
import { NotFoundError } from '../../core/errors';

export const playbackRouter = Router();

const CreateSessionSchema = z.object({
  movieId: z.string().uuid(),
  episodeId: z.string().uuid().optional(),
  deviceId: z.string().min(3),
});

const HeartbeatSchema = z.object({
  sessionToken: z.string().min(10),
  currentPositionSeconds: z.number().int().nonnegative(),
  durationDeltaSeconds: z.number().int().nonnegative().default(30),
});

// 1. Create Playback Session
playbackRouter.post(
  '/session',
  authenticate,
  validate(CreateSessionSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const result = await PlaybackService.createSession(
        req.user!.sub,
        req.body.movieId,
        req.body.deviceId,
        ip,
        req.headers['user-agent'],
        req.body.episodeId
      );
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

// 1b. Create Admin Playback Preview Session (Secure Admin Preview for Published & Unpublished Movies)
playbackRouter.post(
  '/admin/preview-session',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR, AdminRole.UPLOADER]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const result = await PlaybackService.createAdminPreviewSession(
        req.user!.sub,
        req.body.movieId,
        req.body.deviceId || 'admin_preview_device',
        ip,
        req.headers['user-agent'],
        req.body.episodeId
      );
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

// 2. Stream Master Playlist (m3u8)
playbackRouter.get('/stream/:sessionToken/master.m3u8', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const playlist = await PlaybackService.getMasterPlaylist(req.params.sessionToken, ip);

    res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    return res.status(200).send(playlist);
  } catch (err) {
    next(err);
  }
});

// 3. Stream Variant Playlist (1080p, 720p, audio_0, etc.)
playbackRouter.get('/stream/:sessionToken/:rendition/index.m3u8', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const playlist = await PlaybackService.getVariantPlaylist(
      req.params.sessionToken,
      req.params.rendition,
      ip
    );

    res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    return res.status(200).send(playlist);
  } catch (err) {
    next(err);
  }
});

// 3b. Stream Subtitle Playlist (RFC 8216 WebVTT Media Playlist)
playbackRouter.get('/stream/:sessionToken/subtitles/:subtitleId/index.m3u8', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const playlist = await PlaybackService.getSubtitlePlaylist(
      req.params.sessionToken,
      req.params.subtitleId,
      ip
    );

    res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    return res.status(200).send(playlist);
  } catch (err) {
    next(err);
  }
});

// 4. Stream Encrypted Video Segments (.ts)
playbackRouter.get('/stream/:sessionToken/:rendition/:segment', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const session = await PlaybackService.validateActiveSession(req.params.sessionToken, ip);
    const hlsPrefix = await PlaybackService.resolveHlsPrefix(session);

    const segmentStorageKey = `${hlsPrefix}/${req.params.rendition}/${req.params.segment}`;
    if (!(await StorageService.fileExists(segmentStorageKey))) {
      throw new NotFoundError('Segment not found');
    }

    res.setHeader('Content-Type', 'video/mp2t');
    res.setHeader('Cache-Control', 'private, max-age=86400, immutable');

    const stream = StorageService.getReadStream(segmentStorageKey);
    if (!stream) {
      throw new NotFoundError('Failed to read segment');
    }
    return stream.pipe(res);
  } catch (err) {
    next(err);
  }
});

// 5. Deliver AES-128 Key
playbackRouter.get('/keys/:keyId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const sessionToken = req.query.token as string;
    if (!sessionToken) {
      return ResponseUtil.error(res, 401, 'UNAUTHORIZED', 'Playback session token required');
    }

    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const rawKey = await PlaybackService.deliverEncryptionKey(req.params.keyId, sessionToken, ip);

    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store, private');
    return res.status(200).send(rawKey);
  } catch (err) {
    next(err);
  }
});

// 6. Playback Heartbeat
playbackRouter.post('/heartbeat', validate(HeartbeatSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await PlaybackService.processHeartbeat(
      req.body.sessionToken,
      req.body.currentPositionSeconds,
      req.body.durationDeltaSeconds
    );
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

// 7. Terminate Session
playbackRouter.post('/stop', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const sessionToken = req.body.sessionToken;
    if (!sessionToken) {
      return ResponseUtil.error(res, 400, 'BAD_REQUEST', 'sessionToken is required');
    }
    const result = await PlaybackService.terminateSession(sessionToken);
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

