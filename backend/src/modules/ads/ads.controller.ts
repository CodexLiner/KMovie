import { Router, Request, Response, NextFunction } from 'express';
import { AdsService } from './ads.service';
import { UpdateAdsSettingsSchema } from './ads.dto';
import { ResponseUtil } from '../../core/response';
import { authenticate, requireAdmin } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validation.middleware';
import { AdminRole } from '../../core/enums';

export const adsAdminRouter = Router();

adsAdminRouter.use(authenticate, requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN]));

/**
 * GET /api/v1/admin/ads/settings
 * Fetch current Google IMA VAST/VMAP ad settings
 */
adsAdminRouter.get('/settings', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = await AdsService.getSettings();
    return ResponseUtil.success(res, settings, 200);
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/v1/admin/ads/settings
 * Update in-video ads settings from Admin Dashboard
 */
adsAdminRouter.put(
  '/settings',
  validate(UpdateAdsSettingsSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const updated = await AdsService.updateSettings(
        req.user!.sub,
        req.body,
        req.ip || '127.0.0.1'
      );
      return ResponseUtil.success(res, updated, 200);
    } catch (err) {
      next(err);
    }
  }
);
