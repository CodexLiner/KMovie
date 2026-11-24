import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { UnauthorizedError, ForbiddenError } from '../core/errors';
import { AdminRole, PrincipalType } from '../core/enums';

export { AdminRole, PrincipalType };

export interface TokenPayload {
  sub: string;
  email: string;
  type: PrincipalType | 'ADMIN' | 'USER';
  role?: AdminRole;
  isPremium?: boolean;
  deviceId?: string;
  iat?: number;
  exp?: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Missing or malformed Authorization header'));
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, config.jwt.secret) as TokenPayload;
    req.user = decoded;
    next();
  } catch (err: any) {
    if (err.name === 'TokenExpiredError') {
      return next(new UnauthorizedError('Access token expired'));
    }
    return next(new UnauthorizedError('Invalid access token'));
  }
}

export function optionalAuthenticate(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, config.jwt.secret) as TokenPayload;
    req.user = decoded;
  } catch {
    // Ignore invalid or expired token for public/optional authentication routes
  }
  next();
}

export function requireAdmin(allowedRoles?: (AdminRole | string)[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || req.user.type !== PrincipalType.ADMIN) {
      return next(new ForbiddenError('Administrative access required'));
    }

    if (allowedRoles && allowedRoles.length > 0) {
      if (!req.user.role || !allowedRoles.includes(req.user.role)) {
        return next(
          new ForbiddenError(
            `Insufficient permissions. Required role: ${allowedRoles.join(', ')}`
          )
        );
      }
    }
    next();
  };
}

export function requireSubscriber(req: Request, res: Response, next: NextFunction) {
  if (!req.user || req.user.type !== PrincipalType.USER) {
    return next(new ForbiddenError('Subscriber access required'));
  }
  next();
}
