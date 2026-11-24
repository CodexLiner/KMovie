import { Router, Request, Response, NextFunction } from 'express';
import { PeopleService } from './people.service';
import { ResponseUtil } from '../../core/response';
import { optionalAuthenticate } from '../../middleware/auth.middleware';

export const peopleRouter = Router();

peopleRouter.use(optionalAuthenticate);

/**
 * GET /api/v1/people/:personId
 * Unified Person Details & Filmography endpoint.
 * Returns person metadata, acting credits, and directing credits in a single call.
 */
peopleRouter.get('/:personId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const userId = req.user?.sub;

    const data = await PeopleService.getPersonProfile(req.params.personId, page, limit, userId);
    return ResponseUtil.success(res, data, 200);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/people/:personId/movies
 * Returns movies featuring a cast member (Retained for backwards compatibility).
 */
peopleRouter.get('/:personId/movies', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const userId = req.user?.sub;

    const data = await PeopleService.getPersonMovies(req.params.personId, page, limit, userId);
    return ResponseUtil.success(res, data, 200, {
      page,
      limit,
      total: data.movieCount,
      totalPages: Math.ceil(data.movieCount / limit) || 1,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/people/:personId/directed-movies
 * Returns movies directed by this director.
 */
peopleRouter.get('/:personId/directed-movies', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const excludeMovieId = req.query.excludeMovieId as string;
    const userId = req.user?.sub;

    const data = await PeopleService.getDirectedMovies(req.params.personId, excludeMovieId, page, limit, userId);
    return ResponseUtil.success(res, data, 200, {
      page,
      limit,
      total: data.movieCount,
      totalPages: Math.ceil(data.movieCount / limit) || 1,
    });
  } catch (err) {
    next(err);
  }
});
