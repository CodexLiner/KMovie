import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { UserMobileService } from './user-mobile.service';
import { UserService } from './user.service';
import { ResponseUtil } from '../../core/response';
import { validate } from '../../middleware/validation.middleware';
import { authenticate } from '../../middleware/auth.middleware';

export const userMobileRouter = Router();

// All routes require user authentication
userMobileRouter.use(authenticate);

const UpdateProfileSchema = z.object({
  fullName: z.string().min(2).optional(),
  avatarUrl: z.string().url().optional(),
});

// User Profile
userMobileRouter.get('/profile', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const profile = await UserService.getProfile(req.user!.sub);
    return ResponseUtil.success(res, profile, 200);
  } catch (err) {
    next(err);
  }
});

userMobileRouter.patch(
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

// Registered Devices
userMobileRouter.get('/devices', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const devices = await UserService.getRegisteredDevices(req.user!.sub);
    return ResponseUtil.success(res, devices, 200);
  } catch (err) {
    next(err);
  }
});

userMobileRouter.delete('/devices/:deviceId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await UserService.removeDevice(req.user!.sub, req.params.deviceId);
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

const WatchProgressSchema = z.object({
  movieId: z.string().uuid(),
  positionSeconds: z.number().int().min(0),
  durationSeconds: z.number().int().min(0).optional(),
  completed: z.boolean().optional(),
});

// Continue Watching
userMobileRouter.get('/continue-watching', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const result = await UserMobileService.getContinueWatching(req.user!.sub, page, limit);
    return ResponseUtil.success(res, result.items, 200, result.pagination);
  } catch (err) {
    next(err);
  }
});

userMobileRouter.delete('/continue-watching/:movieId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await UserMobileService.removeFromContinueWatching(req.user!.sub, req.params.movieId);
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

// Watch Progress Heartbeat
userMobileRouter.post(
  '/watch-progress',
  validate(WatchProgressSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await UserMobileService.recordWatchProgress(req.user!.sub, req.body);
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

// Watchlist
userMobileRouter.get('/watchlist', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const sort = (req.query.sort as string) || 'added_at_desc';
    const result = await UserMobileService.getWatchlist(req.user!.sub, page, limit, sort);
    return ResponseUtil.success(res, result.items, 200, result.pagination);
  } catch (err) {
    next(err);
  }
});

userMobileRouter.get('/watchlist/:movieId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await UserMobileService.checkWatchlistStatus(req.user!.sub, req.params.movieId);
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

userMobileRouter.post('/watchlist/:movieId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await UserMobileService.addToWatchlist(req.user!.sub, req.params.movieId);
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

userMobileRouter.delete('/watchlist/:movieId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await UserMobileService.removeFromWatchlist(req.user!.sub, req.params.movieId);
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

// Movie Likes
userMobileRouter.get('/likes/:movieId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await UserMobileService.checkLikeStatus(req.user!.sub, req.params.movieId);
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

userMobileRouter.post('/likes/:movieId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await UserMobileService.likeMovie(req.user!.sub, req.params.movieId);
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

userMobileRouter.delete('/likes/:movieId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await UserMobileService.unlikeMovie(req.user!.sub, req.params.movieId);
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

// Watch History
userMobileRouter.get('/watch-history', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const result = await UserMobileService.getWatchHistory(req.user!.sub, page, limit);
    return ResponseUtil.success(res, result.items, 200, result.pagination);
  } catch (err) {
    next(err);
  }
});

userMobileRouter.get('/watch-history/:movieId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await UserMobileService.getMovieWatchHistory(req.user!.sub, req.params.movieId);
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

userMobileRouter.delete('/watch-history/:movieId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await UserMobileService.removeFromWatchHistory(req.user!.sub, req.params.movieId);
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});

userMobileRouter.delete('/watch-history', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await UserMobileService.clearWatchHistory(req.user!.sub);
    return ResponseUtil.success(res, result, 200);
  } catch (err) {
    next(err);
  }
});
