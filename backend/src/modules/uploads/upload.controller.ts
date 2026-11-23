import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { UploadService } from './upload.service';
import { ResponseUtil } from '../../core/response';
import { validate } from '../../middleware/validation.middleware';
import { authenticate, requireAdmin } from '../../middleware/auth.middleware';
import { InitiateUploadSchema, CompleteUploadSchema } from './upload.dto';
import { AdminRole } from '../../core/enums';

const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 }, // Max 100MB per chunk
});

export const uploadRouter = Router();

uploadRouter.use(authenticate, requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.EDITOR, AdminRole.UPLOADER]));

// Initiate Multipart Upload
uploadRouter.post(
  '/initiate',
  validate(InitiateUploadSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const result = await UploadService.initiateUpload(
        req.user!.sub,
        req.body,
        ip,
        req.headers['user-agent']
      );
      return ResponseUtil.success(res, result, 201);
    } catch (err) {
      next(err);
    }
  }
);

// Upload Part Chunk
uploadRouter.put(
  '/:id/part/:partNumber',
  memoryUpload.single('chunk'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const partNumber = parseInt(req.params.partNumber, 10);
      let buffer: Buffer;

      if (req.file) {
        buffer = req.file.buffer;
      } else if (req.body && Buffer.isBuffer(req.body)) {
        buffer = req.body;
      } else {
        if (req.readableEnded) {
          return ResponseUtil.error(res, 400, 'BAD_REQUEST', 'No binary chunk data received or stream already consumed');
        }
        // Collect raw body stream if sent as application/octet-stream
        buffer = await new Promise<Buffer>((resolve, reject) => {
          const chunks: Buffer[] = [];
          req.on('data', (c) => chunks.push(c));
          req.on('end', () => resolve(Buffer.concat(chunks)));
          req.on('error', reject);
        });
      }

      const result = await UploadService.uploadPart(req.params.id, partNumber, buffer);
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

// Check Progress
uploadRouter.get('/:id/progress', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await UploadService.getUploadProgress(req.params.id);
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

// Complete Upload
uploadRouter.post(
  '/:id/complete',
  validate(CompleteUploadSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const result = await UploadService.completeUpload(
        req.user!.sub,
        req.params.id,
        req.body.expectedSha256,
        ip,
        req.headers['user-agent']
      );
      return ResponseUtil.success(res, result, 202);
    } catch (err) {
      next(err);
    }
  }
);

// Cancel Upload
uploadRouter.post('/:id/cancel', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const result = await UploadService.cancelUpload(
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
