import { Router, Request, Response, NextFunction } from 'express';
import { DiscoverService } from './discover.service';
import { ResponseUtil } from '../../core/response';
import { optionalAuthenticate } from '../../middleware/auth.middleware';

export const discoverRouter = Router();

discoverRouter.use(optionalAuthenticate);

/**
 * GET /api/v1/discover/taxonomies
 * Returns all available genres and categories with movie counts for browsing tabs/chips.
 */
discoverRouter.get('/taxonomies', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const taxonomies = await DiscoverService.getTaxonomies();
    return ResponseUtil.success(res, taxonomies, 200);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/discover
 * Unified Content Discovery & Catalog Browsing Endpoint.
 * Merges Discovery Rails, Genres, and Categories into a single composable query endpoint.
 * Query Params:
 *  - type / sort: 'trending' | 'popular' | 'top-rated' | 'latest' | 'most-watched' | 'hidden-gems'
 *  - genre: genre slug or ID (e.g. 'action', 'sci-fi')
 *  - category: category slug or ID (e.g. 'blockbusters', 'originals')
 *  - language: e.g. 'en', 'ko'
 *  - year: e.g. 2024
 *  - page, limit
 */
discoverRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const type = (req.query.type as any) || (req.query.sort as any) || (req.query.category_type as any) || 'trending';
    const genre = req.query.genre as string;
    const category = req.query.category as string;
    const language = req.query.language as string;
    const year = req.query.year ? parseInt(req.query.year as string, 10) : undefined;
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const userId = req.user?.sub;

    const data = await DiscoverService.getUnifiedDiscoveryFeed({
      type,
      genre,
      category,
      language,
      year,
      page,
      limit,
      userId,
    });

    return ResponseUtil.success(res, data.items, 200, {
      page: data.page,
      limit,
      total: data.total,
      totalPages: data.totalPages,
      activeFilter: data.activeFilter,
    });
  } catch (err) {
    next(err);
  }
});

// Curated rail shortcuts (/trending, /popular, /top-rated, /latest, /most-watched, /hidden-gems)
const DISCOVERY_RAIL_TYPES = ['trending', 'popular', 'top-rated', 'latest', 'most-watched', 'hidden-gems'] as const;

DISCOVERY_RAIL_TYPES.forEach((railType) => {
  discoverRouter.get(`/${railType}`, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 20;
      const userId = req.user?.sub;
      const data = await DiscoverService.getUnifiedDiscoveryFeed({ type: railType, page, limit, userId });
      return ResponseUtil.success(res, data.items, 200, {
        page: data.page,
        limit,
        total: data.total,
        totalPages: data.totalPages,
        activeFilter: data.activeFilter,
      });
    } catch (err) {
      next(err);
    }
  });
});
