import { Router, Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service';
import { ResponseUtil } from '../../core/response';
import { validate } from '../../middleware/validation.middleware';
import {
  authenticate,
  requireAdmin,
  requireSubscriber,
} from '../../middleware/auth.middleware';
import {
  AdminLoginSchema,
  UserRegisterSchema,
  UserLoginSchema,
  GoogleSignInSchema,
  TokenRefreshSchema,
  UserStatusUpdateSchema,
} from './auth.dto';
import { AdminRole } from '../../core/enums';

export const authRouter = Router();

// --- Admin Authentication Routes ---
authRouter.post(
  '/admin/login',
  validate(AdminLoginSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const result = await AuthService.adminLogin(
        req.body.email,
        req.body.password,
        ip,
        req.headers['user-agent']
      );
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

// --- User Registration & Login ---
authRouter.post(
  '/user/register',
  validate(UserRegisterSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const result = await AuthService.userRegister({
        ...req.body,
        ipAddress: ip,
      });
      return ResponseUtil.success(res, result, 201);
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  '/user/login',
  validate(UserLoginSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await AuthService.userLogin(req.body);
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post(
  '/user/google',
  validate(GoogleSignInSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await AuthService.googleSignIn(req.body);
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

// --- Token Refresh ---
authRouter.post(
  '/token/refresh',
  validate(TokenRefreshSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await AuthService.refreshToken(
        req.body.refreshToken,
        req.body.deviceId
      );
      return ResponseUtil.success(res, result, 200);
    } catch (err) {
      next(err);
    }
  }
);

// --- User Logout ---
authRouter.post(
  '/logout',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const deviceId = req.user?.deviceId || (req.user?.type === 'ADMIN' ? 'admin-portal' : 'default');
      await AuthService.logout(req.user!.sub, deviceId);
      return ResponseUtil.success(res, { message: 'Successfully logged out' }, 200);
    } catch (err) {
      next(err);
    }
  }
);

// --- Admin Audit Logs Listing ---
authRouter.get(
  '/admin/audit-logs',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 20;
      const result = await AuthService.listAdminAuditLogs({
        adminId: req.query.adminId as string,
        entityType: req.query.entityType as string,
        entityId: req.query.entityId as string,
        page,
        limit,
      });
      return ResponseUtil.success(res, result.items, 200, result.meta);
    } catch (err) {
      next(err);
    }
  }
);

// --- User Management (Admin Only) ---
authRouter.get(
  '/admin/users',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 20;
      const search = req.query.search as string;
      const result = await AuthService.listUsers(page, limit, search);
      return ResponseUtil.success(res, result.users, 200, result.meta);
    } catch (err) {
      next(err);
    }
  }
);

authRouter.patch(
  '/admin/users/:id/status',
  authenticate,
  requireAdmin([AdminRole.SUPER_ADMIN, AdminRole.ADMIN]),
  validate(UserStatusUpdateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
      const result = await AuthService.updateUserStatus(
        req.user!.sub,
        req.params.id,
        req.body.status,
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
