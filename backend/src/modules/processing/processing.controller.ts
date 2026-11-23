import { Router, Request, Response, NextFunction } from 'express';
import { VideoProcessService } from './processing.service';
import { ResponseUtil } from '../../core/response';
import { authenticate, requireAdmin } from '../../middleware/auth.middleware';
import { AdminRole } from '../../core/enums';

export const processingRouter = Router();

processingRouter.use(authenticate, requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR, AdminRole.UPLOADER]));

// Get Job Status & Logs
processingRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const job = await VideoProcessService.getJobStatus(req.params.id);
    return ResponseUtil.success(res, job, 200);
  } catch (err) {
    next(err);
  }
});

// Retry Failed Processing Job
processingRouter.post('/:id/retry', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await VideoProcessService.retryJob(req.params.id, {
      forceAll: req.body?.forceAll === true,
      targetRendition: req.body?.targetRendition,
    });
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

// Cancel Processing Job
processingRouter.post('/:id/cancel', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await VideoProcessService.cancelJob(req.params.id);
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});
