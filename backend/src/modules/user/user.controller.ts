import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { UserService } from './user.service';
import { ResponseUtil } from '../../core/response';
import { validate } from '../../middleware/validation.middleware';
import { authenticate, requireSubscriber } from '../../middleware/auth.middleware';

export const userRouter = Router();

userRouter.use(authenticate, requireSubscriber);

const UpdateProfileSchema = z.object({
  fullName: z.string().min(2).optional(),
  avatarUrl: z.string().url().optional(),
});

// Get User Profile
userRouter.get('/profile', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const profile = await UserService.getProfile(req.user!.sub);
    return ResponseUtil.success(res, profile, 200);
  } catch (err) {
    next(err);
  }
});

// Update Profile
userRouter.patch(
  '/profile',
  validate(UpdateProfileSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const profile = await UserService.updateProfile(req.user!.sub, req.body);
      return ResponseUtil.success(res, profile, 200);
    } catch (err) {
      next(err);
    }
  }
);

// Continue Watching Feed
userRouter.get('/continue-watching', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = parseInt(req.query.limit as string, 10) || 10;
    const items = await UserService.getContinueWatching(req.user!.sub, limit);
    return ResponseUtil.success(res, items, 200);
  } catch (err) {
    next(err);
  }
});

// Watchlist
userRouter.get('/watchlist', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await UserService.getWatchlist(req.user!.sub);
    return ResponseUtil.success(res, items, 200);
  } catch (err) {
    next(err);
  }
});

userRouter.post('/watchlist/:movieId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await UserService.addToWatchlist(req.user!.sub, req.params.movieId);
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

userRouter.delete('/watchlist/:movieId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await UserService.removeFromWatchlist(req.user!.sub, req.params.movieId);
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

// Devices
userRouter.get('/devices', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const devices = await UserService.getRegisteredDevices(req.user!.sub);
    return ResponseUtil.success(res, devices, 200);
  } catch (err) {
    next(err);
  }
});

userRouter.delete('/devices/:deviceId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await UserService.removeDevice(req.user!.sub, req.params.deviceId);
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

