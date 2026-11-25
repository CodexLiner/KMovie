import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { TMDBService } from './tmdb.service';
import { ResponseUtil } from '../../core/response';
import { validate } from '../../middleware/validation.middleware';
import { authenticate, requireAdmin } from '../../middleware/auth.middleware';
import { AdminRole } from '../../core/enums';

export const tmdbRouter = Router();

const TMDBImportSchema = z.object({
  tmdbId: z.number().int().positive(),
  mediaType: z.enum(['movie', 'tv']).optional().default('movie'),
});

// All TMDB routes are restricted to Admin/Editor
tmdbRouter.use(authenticate, requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]));

// Search TMDB (Multi-term, URL, ID, Type, Language, Year)
tmdbRouter.get('/search', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query.query as string;
    const type = (req.query.type as 'movie' | 'tv' | 'all') || 'all';
    const language = req.query.language as string | undefined;
    const year = req.query.year ? parseInt(req.query.year as string, 10) : undefined;
    const page = parseInt(req.query.page as string, 10) || 1;

    if (!query) {
      return ResponseUtil.error(res, 400, 'BAD_REQUEST', 'Query parameter is required');
    }

    const results = await TMDBService.searchTMDB(query, {
      type,
      language,
      year,
      page,
    });
    return ResponseUtil.success(res, results, 200);
  } catch (err) {
    next(err);
  }
});

// Preview TMDB details before importing (Movie or Web Series)
tmdbRouter.get('/preview/:tmdbId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tmdbId = parseInt(req.params.tmdbId, 10);
    const type = (req.query.type as 'movie' | 'tv') || 'movie';
    const details = type === 'tv'
      ? await TMDBService.getTVDetails(tmdbId)
      : await TMDBService.getMovieDetails(tmdbId);
    return ResponseUtil.success(res, details, 200);
  } catch (err) {
    next(err);
  }
});

// Import movie or web series from TMDB
tmdbRouter.post(
  '/import',
  validate(TMDBImportSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const { tmdbId, mediaType } = req.body;

      const result = mediaType === 'tv'
        ? await TMDBService.importSeries(
            req.user!.sub,
            tmdbId,
            ip,
            req.headers['user-agent']
          )
        : await TMDBService.importMovie(
            req.user!.sub,
            tmdbId,
            ip,
            req.headers['user-agent']
          );

      return ResponseUtil.success(res, result, 201);
    } catch (err) {
      next(err);
    }
  }
);

// Compare current metadata with live TMDB data
tmdbRouter.get('/compare/:movieId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const comparison = await TMDBService.compareMetadata(req.params.movieId);
    return ResponseUtil.success(res, comparison, 200);
  } catch (err) {
    next(err);
  }
});

// Refresh metadata of already imported movie
tmdbRouter.post('/refresh/:movieId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const result = await TMDBService.refreshMetadata(
      req.user!.sub,
      req.params.movieId,
      ip,
      req.headers['user-agent']
    );
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

// Find missing seasons & episodes for a series by comparing DB vs TMDB
tmdbRouter.get('/series/:seriesId/missing', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const overrideTmdbId = req.query.tmdbId ? parseInt(req.query.tmdbId as string, 10) : undefined;
    const result = await TMDBService.findMissingSeriesUpdates(req.params.seriesId, overrideTmdbId);
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

const SyncMissingSeriesSchema = z.object({
  tmdbId: z.number().int().positive().optional(),
  syncAll: z.boolean().optional(),
  seasonNumbers: z.array(z.number().int()).optional(),
  episodes: z
    .array(
      z.object({
        seasonNumber: z.number().int(),
        episodeNumbers: z.array(z.number().int()),
      })
    )
    .optional(),
});

// Import missing seasons / episodes from TMDB into our DB
tmdbRouter.post(
  '/series/:seriesId/sync-missing',
  validate(SyncMissingSeriesSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const result = await TMDBService.syncMissingSeriesUpdates(
        req.user!.sub,
        req.params.seriesId,
        req.body,
        ip,
        req.headers['user-agent']
      );
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);
