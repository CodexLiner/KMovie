import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { CollectionService } from './collection.service';
import { ResponseUtil } from '../../core/response';
import { validate } from '../../middleware/validation.middleware';
import { authenticate, requireAdmin } from '../../middleware/auth.middleware';
import { AdminRole } from '../../core/enums';

export const collectionRouter = Router();

const CreateCollectionSchema = z.object({
  title: z.string().min(1).max(200),
  slug: z.string().min(1).max(220),
  description: z.string().optional(),
  isFeatured: z.boolean().default(false),
  displayOrder: z.number().int().default(0),
  backdropUrl: z.string().optional(),
  posterUrl: z.string().optional(),
  movieIds: z.array(z.string().uuid()).optional(),
});

const UpdateCollectionSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  slug: z.string().min(1).max(220).optional(),
  description: z.string().optional(),
  isFeatured: z.boolean().optional(),
  displayOrder: z.number().int().optional(),
  backdropUrl: z.string().optional(),
  posterUrl: z.string().optional(),
});

const AddCollectionMovieSchema = z.object({
  movieId: z.string().uuid(),
  sortOrder: z.number().int().default(0),
});

const ReorderCollectionMoviesSchema = z.object({
  orders: z.array(
    z.object({
      movieId: z.string().uuid(),
      sortOrder: z.number().int(),
    })
  ),
});

// --- Public / Consumer Discovery Endpoints ---
collectionRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const featured = req.query.featured === 'true';
    const collections = await CollectionService.listCollections(featured);
    return ResponseUtil.success(res, collections, 200);
  } catch (err) {
    next(err);
  }
});

collectionRouter.get('/public', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const featured = req.query.featured === 'true';
    const collections = await CollectionService.listCollections(featured);
    return ResponseUtil.success(res, collections, 200);
  } catch (err) {
    next(err);
  }
});

collectionRouter.get('/public/trending', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = parseInt(req.query.limit as string, 10) || 10;
    const trending = await CollectionService.getTrendingRail(limit);
    return ResponseUtil.success(res, trending, 200);
  } catch (err) {
    next(err);
  }
});

collectionRouter.get('/public/latest', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = parseInt(req.query.limit as string, 10) || 10;
    const latest = await CollectionService.getLatestReleasesRail(limit);
    return ResponseUtil.success(res, latest, 200);
  } catch (err) {
    next(err);
  }
});

collectionRouter.get('/public/:slug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const collection = await CollectionService.getCollectionWithMovies(req.params.slug);
    return ResponseUtil.success(res, collection, 200);
  } catch (err) {
    next(err);
  }
});

collectionRouter.get('/:id/movies', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 50;
    const data = await CollectionService.getCollectionWithMovies(req.params.id, page, limit);
    return ResponseUtil.success(res, data.movies, 200, {
      page: data.page,
      limit,
      total: data.total,
      totalPages: data.totalPages,
    });
  } catch (err) {
    next(err);
  }
});

collectionRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (['admin', 'public'].includes(req.params.id)) return next();
    const data = await CollectionService.getCollectionWithMovies(req.params.id);
    return ResponseUtil.success(res, data.collection || data, 200);
  } catch (err) {
    next(err);
  }
});

// --- Admin Collection Management ---
collectionRouter.post(
  '/admin',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  validate(CreateCollectionSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const col = await CollectionService.createCollection(req.body);
      return ResponseUtil.success(res, col, 201);
    } catch (err) {
      next(err);
    }
  }
);

collectionRouter.get(
  '/admin/:id',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await CollectionService.getCollectionWithMovies(req.params.id, 1, 100);
      return ResponseUtil.success(res, data, 200);
    } catch (err) {
      next(err);
    }
  }
);

collectionRouter.put(
  '/admin/:id',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  validate(UpdateCollectionSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const col = await CollectionService.updateCollection(req.params.id, req.body);
      return ResponseUtil.success(res, col, 200);
    } catch (err) {
      next(err);
    }
  }
);

collectionRouter.delete(
  '/admin/:id',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await CollectionService.deleteCollection(req.params.id);
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

collectionRouter.post(
  '/admin/:id/movies',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  validate(AddCollectionMovieSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await CollectionService.addMovieToCollection(
        req.params.id,
        req.body.movieId,
        req.body.sortOrder
      );
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

collectionRouter.delete(
  '/admin/:id/movies/:movieId',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await CollectionService.removeMovieFromCollection(
        req.params.id,
        req.params.movieId
      );
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

collectionRouter.put(
  '/admin/:id/movies/reorder',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR]),
  validate(ReorderCollectionMoviesSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await CollectionService.reorderCollectionMovies(
        req.params.id,
        req.body.orders
      );
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);
