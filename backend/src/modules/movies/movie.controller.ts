import { Router, Request, Response, NextFunction } from 'express';
import { MovieService } from './movie.service';
import { MovieDetailsService } from './movie-details.service';
import { RecommendationService } from '../recommendations/recommendation.service';
import { ResponseUtil } from '../../core/response';
import { validate } from '../../middleware/validation.middleware';
import { authenticate, optionalAuthenticate, requireAdmin } from '../../middleware/auth.middleware';
import {
  CreateMovieSchema,
  UpdateMovieSchema,
  AddSubtitleSchema,
  AddAudioTrackSchema,
  BulkMovieActionSchema,
} from './movie.dto';
import { AdminRole } from '../../core/enums';

export const movieRouter = Router();

// --- Public / Consumer Catalog Routes ---
movieRouter.get('/public/catalog', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const result = await MovieService.listMovies(
      {
        page,
        limit,
        genreSlug: req.query.genre as string,
        language: req.query.language as string,
        year: req.query.year ? parseInt(req.query.year as string, 10) : undefined,
        isFeatured: req.query.featured === 'true' ? true : undefined,
        isPremium: req.query.premium === 'true' ? true : undefined,
        search: req.query.search as string,
        sortBy: req.query.sortBy as any,
        sortOrder: req.query.sortOrder as any,
      },
      true // Published only
    );
    return ResponseUtil.success(res, result.movies, 200, result.meta);
  } catch (err) {
    next(err);
  }
});

// --- Netflix-Style Unified Composite Movie Details API ---

/**
 * GET /api/v1/movies/:id
 * Primary Single-Call Composite Movie Details Endpoint.
 * Delivers 100% of the movie screen in one roundtrip:
 * - Metadata (title, overview, director, rating, age rating, runtime, genres, categories)
 * - Media & streaming qualities (qualities, audio languages, subtitles)
 * - Playable trailers with streamUrl & thumbnailUrl
 * - Cast & crew with portraits and character roles
 * - User personal state (isInWatchlist, watchProgress %, canPlay, requiresSubscription)
 * - Contextual shelves ("More Like This" similar titles + "More From Director")
 */
movieRouter.get('/:id', optionalAuthenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Avoid capturing admin or other sub-routes
    if (['admin', 'public', 'genres'].includes(req.params.id)) return next();

    const userId = req.user?.sub;
    const isAdmin = req.user?.type === 'ADMIN';
    const similarLimit = req.query.similarLimit ? parseInt(req.query.similarLimit as string, 10) : undefined;

    const details = await MovieDetailsService.getMovieDetails(req.params.id, userId, isAdmin, { similarLimit });
    return ResponseUtil.success(res, details, 200);
  } catch (err) {
    next(err);
  }
});

// --- Auxiliary / Pagination & Backward-Compatibility Sub-Endpoints ---

/**
 * GET /api/v1/movies/:id/similar
 * Optional overflow pagination endpoint when a client scrolls past the first 10 similar titles.
 */
movieRouter.get('/:id/similar', optionalAuthenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = parseInt(req.query.limit as string, 10) || 12;
    const offset = parseInt(req.query.offset as string, 10) || 0;
    const userId = req.user?.sub;

    const data = await RecommendationService.getSimilarMovies(req.params.id, userId, limit, offset);
    return ResponseUtil.success(res, data.items, 200, {
      total: data.total,
      limit,
      offset,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/movies/:id/trailers
 * Backward-compatibility alias (trailers are already included inside GET /movies/:id media.trailers).
 */
movieRouter.get('/:id/trailers', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const trailers = await MovieDetailsService.getMovieTrailers(req.params.id);
    return ResponseUtil.success(res, trailers, 200);
  } catch (err) {
    next(err);
  }
});

// --- Admin Movie Management Routes ---
movieRouter.post(
  '/admin',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  validate(CreateMovieSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const movie = await MovieService.createMovie(
        req.user!.sub,
        req.body,
        ip,
        req.headers['user-agent']
      );
      return ResponseUtil.success(res, movie, 201);
    } catch (err) {
      next(err);
    }
  }
);

movieRouter.get(
  '/admin/list',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR, AdminRole.UPLOADER]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 20;
      const result = await MovieService.listMovies(
        {
          page,
          limit,
          status: req.query.status as string,
          contentType: req.query.contentType as any,
          search: req.query.search as string,
          sortBy: req.query.sortBy as any,
          sortOrder: req.query.sortOrder as any,
        },
        false // Include all statuses
      );
      return ResponseUtil.success(res, result.movies, 200, result.meta);
    } catch (err) {
      next(err);
    }
  }
);

movieRouter.get(
  '/admin/:id',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR, AdminRole.UPLOADER]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const movie = await MovieService.getMovieById(req.params.id, false);
      return ResponseUtil.success(res, movie, 200);
    } catch (err) {
      next(err);
    }
  }
);

movieRouter.put(
  '/admin/:id',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  validate(UpdateMovieSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const movie = await MovieService.updateMovie(
        req.user!.sub,
        req.params.id,
        req.body,
        ip,
        req.headers['user-agent']
      );
      return ResponseUtil.success(res, movie, 200);
    } catch (err) {
      next(err);
    }
  }
);

movieRouter.delete(
  '/admin/:id',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const result = await MovieService.deleteMovie(
        req.user!.sub,
        req.params.id,
        ip,
        req.headers['user-agent']
      );
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

// Add Subtitle
movieRouter.post(
  '/admin/:id/subtitles',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  validate(AddSubtitleSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const sub = await MovieService.addSubtitle(req.params.id, req.body);
      return ResponseUtil.success(res, sub, 201);
    } catch (err) {
      next(err);
    }
  }
);

// Delete Subtitle
movieRouter.delete(
  '/admin/:id/subtitles/:subtitleId',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await MovieService.deleteSubtitle(req.params.id, req.params.subtitleId);
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

// Set Default Subtitle
movieRouter.patch(
  '/admin/:id/subtitles/:subtitleId/default',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await MovieService.setDefaultSubtitle(req.params.id, req.params.subtitleId);
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

// Add Audio Track
movieRouter.post(
  '/admin/:id/audio',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  validate(AddAudioTrackSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const audio = await MovieService.addAudioTrack(req.params.id, req.body);
      return ResponseUtil.success(res, audio, 201);
    } catch (err) {
      next(err);
    }
  }
);

// Delete Audio Track
movieRouter.delete(
  '/admin/:id/audio/:audioTrackId',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await MovieService.deleteAudioTrack(req.params.id, req.params.audioTrackId);
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

// Set Default Audio Track
movieRouter.patch(
  '/admin/:id/audio/:audioTrackId/default',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await MovieService.setDefaultAudioTrack(req.params.id, req.params.audioTrackId);
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

// Series Seasons & Episodes CRUD
movieRouter.post(
  '/admin/:id/seasons',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const season = await MovieService.createSeason(req.params.id, req.body);
      return ResponseUtil.success(res, season, 201);
    } catch (err) {
      next(err);
    }
  }
);

movieRouter.patch(
  '/admin/:id/seasons/:seasonId',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const season = await MovieService.updateSeason(req.params.id, req.params.seasonId, req.body);
      return ResponseUtil.success(res, season, 200);
    } catch (err) {
      next(err);
    }
  }
);

movieRouter.delete(
  '/admin/:id/seasons/:seasonId',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await MovieService.deleteSeason(req.params.id, req.params.seasonId);
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

movieRouter.post(
  '/admin/:id/seasons/:seasonId/episodes',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ep = await MovieService.createEpisode(req.params.id, req.params.seasonId, req.body);
      return ResponseUtil.success(res, ep, 201);
    } catch (err) {
      next(err);
    }
  }
);

movieRouter.patch(
  '/admin/:id/episodes/:episodeId',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ep = await MovieService.updateEpisode(req.params.id, req.params.episodeId, req.body);
      return ResponseUtil.success(res, ep, 200);
    } catch (err) {
      next(err);
    }
  }
);

movieRouter.delete(
  '/admin/:id/episodes/:episodeId',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await MovieService.deleteEpisode(req.params.id, req.params.episodeId);
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

// Duplicate Movie Metadata
movieRouter.post(
  '/admin/:id/duplicate',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const result = await MovieService.duplicateMovie(
        req.user!.sub,
        req.params.id,
        ip,
        req.headers['user-agent']
      );
      return ResponseUtil.success(res, result, 201);
    } catch (err) {
      next(err);
    }
  }
);

// Bulk Movie Actions
movieRouter.post(
  '/admin/bulk',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN]),
  validate(BulkMovieActionSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const result = await MovieService.bulkAction(
        req.user!.sub,
        req.body.action,
        req.body.movieIds,
        req.body.reason,
        ip,
        req.headers['user-agent']
      );
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

// Get All Genres (Dynamic Catalog)
movieRouter.get('/genres', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const genres = await MovieService.getGenres();
    return ResponseUtil.success(res, genres, 200);
  } catch (err) {
    next(err);
  }
});

// Upload Movie Poster or Backdrop directly
movieRouter.post(
  '/admin/:id/images',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { type, imageBase64 } = req.body;
      if (!type || !['poster', 'backdrop'].includes(type)) {
        return ResponseUtil.error(res, 400, 'VALIDATION_FAILED', 'type must be poster or backdrop');
      }
      if (!imageBase64) {
        return ResponseUtil.error(res, 400, 'VALIDATION_FAILED', 'imageBase64 is required');
      }

      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const result = await MovieService.uploadMovieImage(
        req.user!.sub,
        req.params.id,
        type,
        imageBase64,
        ip,
        req.headers['user-agent']
      );
      return ResponseUtil.success(res, result, 201);
    } catch (err) {
      next(err);
    }
  }
);

