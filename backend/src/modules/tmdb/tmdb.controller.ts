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
});

// All TMDB routes are restricted to Admin/Editor
tmdbRouter.use(authenticate, requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]));

// Search TMDB
tmdbRouter.get('/search', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query.query as string;
    const page = parseInt(req.query.page as string, 10) || 1;
    if (!query) {
      return ResponseUtil.error(res, 400, 'BAD_REQUEST', 'Query parameter is required');
    }
    const results = await TMDBService.searchMovies(query, page);
    return ResponseUtil.success(res, results, 200);
  } catch (err) {
    next(err);
  }
});

// Preview TMDB details before importing
tmdbRouter.get('/preview/:tmdbId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tmdbId = parseInt(req.params.tmdbId, 10);
    const details = await TMDBService.getMovieDetails(tmdbId);
    return ResponseUtil.success(res, details, 200);
  } catch (err) {
    next(err);
  }
});

// Import movie from TMDB
tmdbRouter.post(
  '/import',
  validate(TMDBImportSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const result = await TMDBService.importMovie(
        req.user!.sub,
        req.body.tmdbId,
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
