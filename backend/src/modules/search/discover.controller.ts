import { Router, Request, Response, NextFunction } from 'express';
import { RecommendationService } from '../recommendations/recommendation.service';
import { SearchService } from './search.service';
import { ResponseUtil } from '../../core/response';
import { optionalAuthenticate } from '../../middleware/auth.middleware';

export const discoverRouter = Router();

discoverRouter.use(optionalAuthenticate);

/**
 * GET /api/v1/discover
 * Unified Discovery Endpoint. Replaces multiple fragmented rail endpoints.
 * Query Params:
 *  - type: 'trending' | 'popular' | 'top-rated' | 'latest' | 'most-watched' | 'hidden-gems' (default: 'trending')
 *  - window: 'day' | 'week' | 'month' (default: 'week' for trending)
 *  - page, limit
 */
discoverRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const type = (req.query.type as any) || (req.query.category as any) || 'trending';
    const window = (req.query.window as 'day' | 'week' | 'month') || 'week';
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const userId = req.user?.sub;

    const data = await RecommendationService.getDiscoveryFeed(type, window, page, limit, userId);
    return ResponseUtil.success(res, data.items, 200, {
      page: data.page,
      limit,
      total: data.total,
      totalPages: data.totalPages,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/discover/trending (Alias)
discoverRouter.get('/trending', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const window = (req.query.window as 'day' | 'week' | 'month') || 'week';
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const userId = req.user?.sub;

    const data = await RecommendationService.getDiscoveryFeed('trending', window, page, limit, userId);
    return ResponseUtil.success(res, data.items, 200, {
      page: data.page,
      limit,
      total: data.total,
      totalPages: data.totalPages,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/discover/popular
discoverRouter.get('/popular', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const userId = req.user?.sub;

    const data = await RecommendationService.getDiscoveryFeed('popular', 'month', page, limit, userId);
    return ResponseUtil.success(res, data.items, 200, {
      page: data.page,
      limit,
      total: data.total,
      totalPages: data.totalPages,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/discover/top-rated
discoverRouter.get('/top-rated', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const userId = req.user?.sub;

    const data = await RecommendationService.getDiscoveryFeed('top-rated', 'month', page, limit, userId);
    return ResponseUtil.success(res, data.items, 200, {
      page: data.page,
      limit,
      total: data.total,
      totalPages: data.totalPages,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/discover/latest
discoverRouter.get('/latest', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const userId = req.user?.sub;

    const data = await RecommendationService.getDiscoveryFeed('latest', 'month', page, limit, userId);
    return ResponseUtil.success(res, data.items, 200, {
      page: data.page,
      limit,
      total: data.total,
      totalPages: data.totalPages,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/discover/most-watched
discoverRouter.get('/most-watched', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const userId = req.user?.sub;

    const data = await RecommendationService.getDiscoveryFeed('most-watched', 'month', page, limit, userId);
    return ResponseUtil.success(res, data.items, 200, {
      page: data.page,
      limit,
      total: data.total,
      totalPages: data.totalPages,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/discover/hidden-gems
discoverRouter.get('/hidden-gems', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const userId = req.user?.sub;

    const data = await RecommendationService.getDiscoveryFeed('hidden-gems', 'month', page, limit, userId);
    return ResponseUtil.success(res, data.items, 200, {
      page: data.page,
      limit,
      total: data.total,
      totalPages: data.totalPages,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/discover/filters
discoverRouter.get('/filters', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters = await SearchService.getAvailableFilters();
    return ResponseUtil.success(res, filters, 200);
  } catch (err) {
    next(err);
  }
});
