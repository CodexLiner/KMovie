import { Router, Request, Response, NextFunction } from 'express';
import { HomeService } from './home.service';
import { ResponseUtil } from '../../core/response';
import { optionalAuthenticate } from '../../middleware/auth.middleware';

export const homeRouter = Router();

// Apply optional authentication so logged-in users get personalized data
homeRouter.use(optionalAuthenticate);

/**
 * GET /api/v1/home
 * Unified home screen feed for Android / OTT mobile application.
 */
homeRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.sub;
    const homeData = await HomeService.getHomeScreen(userId);
    return ResponseUtil.success(res, homeData, 200);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/v1/home/sections/:sectionId/items
 * Independent pagination endpoint for home screen sections.
 */
homeRouter.get('/sections/:sectionId/items', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { sectionId } = req.params;
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const userId = req.user?.sub;

    const sectionData = await HomeService.getSectionItems(sectionId, page, limit, userId);
    return ResponseUtil.success(res, sectionData, 200);
  } catch (err) {
    next(err);
  }
});
