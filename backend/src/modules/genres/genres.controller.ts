import { Router, Request, Response, NextFunction } from 'express';
import { GenresCategoriesService } from './genres.service';
import { ResponseUtil } from '../../core/response';
import { optionalAuthenticate } from '../../middleware/auth.middleware';

export const genresRouter = Router();

genresRouter.use(optionalAuthenticate);

// GET /api/v1/genres
genresRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const genres = await GenresCategoriesService.listGenres();
    return ResponseUtil.success(res, genres, 200);
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/genres/:genreId
genresRouter.get('/:genreId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const genre = await GenresCategoriesService.getGenreById(req.params.genreId);
    return ResponseUtil.success(res, genre, 200);
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/genres/:genreId/movies
genresRouter.get('/:genreId/movies', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const userId = req.user?.sub;

    const data = await GenresCategoriesService.getMoviesByGenre(req.params.genreId, page, limit, userId);
    return ResponseUtil.success(res, { genre: data.genre, items: data.items }, 200, {
      page: data.page,
      limit,
      total: data.total,
      totalPages: data.totalPages,
    });
  } catch (err) {
    next(err);
  }
});
