import { Router, Request, Response, NextFunction } from 'express';
import { PublishingService } from './publishing.service';
import { ResponseUtil } from '../../core/response';
import { validate } from '../../middleware/validation.middleware';
import { authenticate, requireAdmin } from '../../middleware/auth.middleware';
import { AdminRole } from '../../core/enums';
import { z } from 'zod';

export const publishingRouter = Router();

publishingRouter.use(authenticate, requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN]));

const SchedulePublishSchema = z.object({
  scheduledAt: z.string().datetime(),
});

const UnpublishSchema = z.object({
  reason: z.string().optional(),
});

// Publish Immediately
publishingRouter.post('/:id/publish', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const result = await PublishingService.publishNow(
      req.user!.sub,
      req.params.id,
      ip,
      req.headers['user-agent']
    );
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

// Schedule Future Publishing
publishingRouter.post(
  '/:id/schedule',
  validate(SchedulePublishSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const result = await PublishingService.schedulePublish(
        req.user!.sub,
        req.params.id,
        new Date(req.body.scheduledAt),
        ip,
        req.headers['user-agent']
      );
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

// Unpublish Immediately
publishingRouter.post(
  '/:id/unpublish',
  validate(UnpublishSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const result = await PublishingService.unpublishNow(
        req.user!.sub,
        req.params.id,
        req.body.reason,
        ip,
        req.headers['user-agent']
      );
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

// Archive Movie
publishingRouter.post('/:id/archive', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const result = await PublishingService.archiveMovie(
      req.user!.sub,
      req.params.id,
      ip,
      req.headers['user-agent']
    );
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

// Restore Movie from Archive
publishingRouter.post('/:id/restore', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const result = await PublishingService.restoreMovie(
      req.user!.sub,
      req.params.id,
      ip,
      req.headers['user-agent']
    );
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});
