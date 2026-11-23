import { Router, Request, Response, NextFunction } from 'express';
import { AnalyticsService } from './analytics.service';
import { ResponseUtil } from '../../core/response';
import { authenticate, requireAdmin } from '../../middleware/auth.middleware';

export const analyticsRouter = Router();

analyticsRouter.use(authenticate, requireAdmin(['SUPER_ADMIN', 'ADMIN']));

analyticsRouter.get('/overview', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await AnalyticsService.getOverview();
    return ResponseUtil.success(res, data, 200);
  } catch (err) {
    next(err);
  }
});

