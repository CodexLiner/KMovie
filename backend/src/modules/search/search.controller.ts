import { Router, Request, Response, NextFunction } from 'express';
import { SearchService } from './search.service';
import { ResponseUtil } from '../../core/response';
import { optionalAuthenticate } from '../../middleware/auth.middleware';

export const searchRouter = Router();

searchRouter.use(optionalAuthenticate);

/**
 * GET /api/v1/search/filters
 * Metadata filters for discovery (genres, categories, years, languages, sorting).
 */
searchRouter.get('/filters', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters = await SearchService.getAvailableFilters();
    return ResponseUtil.success(res, filters, 200);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/search/suggestions?q={query}
 * Instant search suggestions across titles, actors, directors and genres.
 */
searchRouter.get('/suggestions', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = (req.query.q as string) || (req.query.query as string) || '';
    const suggestions = await SearchService.getSearchSuggestions(query);
    return ResponseUtil.success(res, suggestions, 200);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/search
 * Comprehensive multi-entity movie search.
 */
searchRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters = {
      query: (req.query.query as string) || (req.query.q as string),
      genre: req.query.genre as string,
      language: req.query.language as string,
      releaseYear: req.query.releaseYear ? parseInt(req.query.releaseYear as string, 10) : undefined,
      minimumRating: req.query.minimumRating ? parseFloat(req.query.minimumRating as string) : undefined,
      isPremium: req.query.isPremium !== undefined ? req.query.isPremium === 'true' : undefined,
      sortBy: req.query.sortBy as any,
      page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
      limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 20,
    };

    const userId = req.user?.sub;
    const result = await SearchService.searchMultiEntity(filters, userId);

    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});
