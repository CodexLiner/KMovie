import { Router, Request, Response, NextFunction } from 'express';
import { MovieService } from './movie.service';
import { ResponseUtil } from '../../core/response';
import { validate } from '../../middleware/validation.middleware';
import { authenticate, requireAdmin } from '../../middleware/auth.middleware';
import {
  CreateMovieSchema,
  UpdateMovieSchema,
  AddSubtitleSchema,
  AddAudioTrackSchema,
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

movieRouter.get('/public/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const movie = await MovieService.getMovieById(req.params.id, true);
    return ResponseUtil.success(res, movie, 200);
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
