import { Router, Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { StorageService } from './storage.service';
import { ResponseUtil } from '../../core/response';
import { Database } from '../../database/pool';

export const storageRouter = Router();

const MIME_MAP: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.vtt': 'text/vtt',
  '.srt': 'text/plain',
  '.m3u8': 'application/vnd.apple.mpegurl',
};

// Stream public assets (posters, backdrops, cast photos, subtitles)
storageRouter.get('/asset/*', async (req: Request, res: Response, next: NextFunction) => {
  try {
    let rawKey = req.params[0];
    if (!rawKey) {
      return ResponseUtil.error(res, 400, 'BAD_REQUEST', 'Asset key is required');
    }

    // Resolve UUID asset IDs from movie_assets table
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawKey);
    if (isUuid) {
      const assetRes = await Database.query(
        `SELECT storage_key FROM movie_assets WHERE id = $1`,
        [rawKey]
      );
      if (assetRes.rowCount && assetRes.rows[0].storage_key) {
        const storedKey = assetRes.rows[0].storage_key;
        if (storedKey.startsWith('http://') || storedKey.startsWith('https://')) {
          return res.redirect(storedKey);
        }
        rawKey = storedKey;
      }
    }

    // Direct HTTP URL redirect
    if (rawKey.startsWith('http://') || rawKey.startsWith('https://')) {
      return res.redirect(rawKey);
    }

    // Security Gate: Restrict access exclusively to public media folders.
    // Masters, raw upload chunks, and sensitive keys are forbidden.
    const ALLOWED_PUBLIC_PREFIXES = ['images/', 'subtitles/'];
    const isAllowed = ALLOWED_PUBLIC_PREFIXES.some((prefix) => rawKey.startsWith(prefix));
    if (!isAllowed) {
      return ResponseUtil.error(
        res,
        403,
        'FORBIDDEN',
        'Direct access to private master video files, upload chunks, or keys is restricted'
      );
    }

    const safePath = StorageService.getAbsolutePath(rawKey);

    if (!fs.existsSync(safePath)) {
      return ResponseUtil.error(res, 404, 'NOT_FOUND', 'Asset not found');
    }

    const ext = path.extname(safePath).toLowerCase();
    const contentType = MIME_MAP[ext] || 'application/octet-stream';

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400, immutable');

    const stream = fs.createReadStream(safePath);
    return stream.pipe(res);
  } catch (err) {
    next(err);
  }
});

