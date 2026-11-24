import { Router, Request, Response, NextFunction } from 'express';
import { GenresCategoriesService } from './genres.service';
import { ResponseUtil } from '../../core/response';
import { optionalAuthenticate } from '../../middleware/auth.middleware';

export const categoriesRouter = Router();

categoriesRouter.use(optionalAuthenticate);

// GET /api/v1/categories
categoriesRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const categories = await GenresCategoriesService.listCategories();
    return ResponseUtil.success(res, categories, 200);
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/categories/:categoryId
categoriesRouter.get('/:categoryId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const category = await GenresCategoriesService.getCategoryById(req.params.categoryId);
    return ResponseUtil.success(res, category, 200);
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/categories/:categoryId/movies
categoriesRouter.get('/:categoryId/movies', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const userId = req.user?.sub;

    const data = await GenresCategoriesService.getMoviesByCategory(req.params.categoryId, page, limit, userId);
    return ResponseUtil.success(res, { category: data.category, items: data.items }, 200, {
      page: data.page,
      limit,
      total: data.total,
      totalPages: data.totalPages,
    });
  } catch (err) {
    next(err);
  }
});
