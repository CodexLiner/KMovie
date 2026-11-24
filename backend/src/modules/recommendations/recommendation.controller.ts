import { Router, Request, Response, NextFunction } from 'express';
import { RecommendationService } from './recommendation.service';
import { ResponseUtil } from '../../core/response';
import { optionalAuthenticate } from '../../middleware/auth.middleware';

export const recommendationRouter = Router();

recommendationRouter.use(optionalAuthenticate);

/**
 * GET /api/v1/recommendations
 * Personalized multi-section recommendations for the authenticated user
 * (with transparent fallback to trending and curated for new/unauthenticated users).
 */
recommendationRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.sub;
    const sections = await RecommendationService.getPersonalizedSections(userId);
    return ResponseUtil.success(res, sections, 200);
  } catch (err) {
    next(err);
  }
});
