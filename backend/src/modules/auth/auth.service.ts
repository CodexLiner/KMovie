import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { Database } from '../../database/pool';
import { CryptoUtil } from '../../core/crypto';
import { config } from '../../config';
import {
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
  NotFoundError,
} from '../../core/errors';
import { AuditService } from '../audit/audit.service';
import { TokenPayload } from '../../middleware/auth.middleware';
import {
  AdminRole,
  PrincipalType,
  UserStatus,
  AuditAction,
  AuditEntityType,
  PlaybackSessionStatus,
} from '../../core/enums';

export class AuthService {
  private static googleClient = new OAuth2Client();

  private static generateAccessToken(payload: Omit<TokenPayload, 'iat' | 'exp'>): string {
    return jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.accessTtl as any,
    });
  }

  private static async issueRefreshToken(
    userId: string,
    deviceId: string
  ): Promise<string> {
    const rawRefreshToken = CryptoUtil.generateRandomToken(32);
    const tokenHash = CryptoUtil.sha256(rawRefreshToken);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + config.jwt.refreshTtlDays);

    await Database.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, device_id, expires_at)
       VALUES ($1, $2, $3, $4)`,
      [userId, tokenHash, deviceId, expiresAt]
    );

    return rawRefreshToken;
  }

  // --- Admin Authentication ---
  static async adminLogin(
    email: string,
    pass: string,
    ipAddress: string,
    userAgent?: string
  ) {
    const adminRes = await Database.query(
      `SELECT * FROM administrators WHERE email = $1`,
      [email.toLowerCase().trim()]
    );

    if (adminRes.rowCount === 0) {
      throw new UnauthorizedError('Invalid admin email or password');
    }

    const admin = adminRes.rows[0];

    if (!admin.is_active) {
      throw new ForbiddenError('Administrator account is deactivated');
    }

    const match = await CryptoUtil.comparePassword(pass, admin.password_hash);
    if (!match) {
      throw new UnauthorizedError('Invalid admin email or password');
    }

    await Database.query(
      `UPDATE administrators SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [admin.id]
    );

    const accessToken = this.generateAccessToken({
      sub: admin.id,
      email: admin.email,
      type: PrincipalType.ADMIN,
      role: admin.role,
      deviceId: 'admin-portal',
    });

    const refreshToken = await this.issueRefreshToken(admin.id, 'admin-portal');

    await AuditService.log({
      adminId: admin.id,
      action: AuditAction.ADMIN_LOGIN,
      entityType: AuditEntityType.ADMINISTRATOR,
      entityId: admin.id,
      ipAddress,
      userAgent,
    });

    return {
      accessToken,
      refreshToken,
      admin: {
        id: admin.id,
        email: admin.email,
        fullName: admin.full_name,
        role: admin.role,
      },
    };
  }

  // --- User Registration & Login ---
  static async userRegister(data: {
    email: string;
    password: string;
    fullName?: string;
    deviceId: string;
    deviceName: string;
    deviceType: string;
    ipAddress: string;
  }) {
    const normalizedEmail = data.email.toLowerCase().trim();
    const existing = await Database.query(
      `SELECT id FROM users WHERE email = $1`,
      [normalizedEmail]
    );

    if (existing.rowCount && existing.rowCount > 0) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await CryptoUtil.hashPassword(data.password);

    const userRes = await Database.query(
      `INSERT INTO users (email, password_hash, full_name, status, is_premium)
       VALUES ($1, $2, $3, $4, FALSE)
       RETURNING id, email, full_name, status, is_premium`,
      [normalizedEmail, passwordHash, data.fullName || null, UserStatus.ACTIVE]
    );

    const user = userRes.rows[0];
    return this.issueUserSession(user, {
      deviceId: data.deviceId,
      deviceName: data.deviceName,
      deviceType: data.deviceType,
    });
  }

  private static async issueUserSession(
    user: { id: string; email: string; full_name: string | null; is_premium: boolean },
    device: { deviceId: string; deviceName: string; deviceType: string }
  ) {
    await Database.query(
      `INSERT INTO devices (user_id, device_id, device_name, device_type)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, device_id) 
       DO UPDATE SET last_active_at = CURRENT_TIMESTAMP, device_name = $3`,
      [user.id, device.deviceId, device.deviceName, device.deviceType]
    );

    const accessToken = this.generateAccessToken({
      sub: user.id,
      email: user.email,
      type: PrincipalType.USER,
      isPremium: user.is_premium,
      deviceId: device.deviceId,
    });

    const refreshToken = await this.issueRefreshToken(user.id, device.deviceId);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        isPremium: user.is_premium,
      },
    };
  }

  static async userLogin(data: {
    email: string;
    password: string;
    deviceId: string;
    deviceName: string;
    deviceType: string;
  }) {
    const normalizedEmail = data.email.toLowerCase().trim();
    const userRes = await Database.query(
      `SELECT * FROM users WHERE email = $1`,
      [normalizedEmail]
    );

    if (userRes.rowCount === 0) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const user = userRes.rows[0];

    if (user.status === UserStatus.SUSPENDED) {
      throw new ForbiddenError('Your account has been suspended. Please contact support.');
    }

    if (!user.password_hash) {
      throw new UnauthorizedError('This account uses Google Sign-In. Please sign in with Google.');
    }

    const match = await CryptoUtil.comparePassword(data.password, user.password_hash);
    if (!match) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return this.issueUserSession(user, {
      deviceId: data.deviceId,
      deviceName: data.deviceName,
      deviceType: data.deviceType,
    });
  }

  static async googleSignIn(data: {
    idToken: string;
    deviceId: string;
    deviceName: string;
    deviceType: string;
  }) {
    let payload;
    try {
      const ticket = await this.googleClient.verifyIdToken({
        idToken: data.idToken,
        audience: config.google.clientIds.length > 0 ? config.google.clientIds : undefined,
      });
      payload = ticket.getPayload();
    } catch {
      throw new UnauthorizedError('Invalid or expired Google ID token');
    }

    if (!payload || !payload.sub || !payload.email || payload.email_verified === false) {
      throw new UnauthorizedError('Google account email is not verified');
    }

    const googleId = payload.sub;
    const normalizedEmail = payload.email.toLowerCase().trim();
    const fullName = payload.name || null;
    const avatarUrl = payload.picture || null;

    const existingRes = await Database.query(
      `SELECT id, email, full_name, avatar_url, status, is_premium, google_id
       FROM users
       WHERE google_id = $1 OR email = $2
       LIMIT 1`,
      [googleId, normalizedEmail]
    );

    let user;
    if (existingRes.rowCount && existingRes.rowCount > 0) {
      user = existingRes.rows[0];
      if (user.status === UserStatus.SUSPENDED) {
        throw new ForbiddenError('Your account has been suspended. Please contact support.');
      }

      if (!user.google_id || (!user.avatar_url && avatarUrl) || (!user.full_name && fullName)) {
        const updatedRes = await Database.query(
          `UPDATE users
           SET google_id = COALESCE(google_id, $1),
               avatar_url = COALESCE(avatar_url, $2),
               full_name = COALESCE(full_name, $3),
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $4
           RETURNING id, email, full_name, is_premium`,
          [googleId, avatarUrl, fullName, user.id]
        );
        user = updatedRes.rows[0];
      }
    } else {
      const insertedRes = await Database.query(
        `INSERT INTO users (email, password_hash, full_name, avatar_url, google_id, auth_provider, status, is_premium)
         VALUES ($1, NULL, $2, $3, $4, 'GOOGLE', $5, FALSE)
         RETURNING id, email, full_name, is_premium`,
        [normalizedEmail, fullName, avatarUrl, googleId, UserStatus.ACTIVE]
      );
      user = insertedRes.rows[0];
    }

    return this.issueUserSession(user, {
      deviceId: data.deviceId,
      deviceName: data.deviceName,
      deviceType: data.deviceType,
    });
  }

  static async refreshToken(rawRefreshToken: string, deviceId: string) {
    const tokenHash = CryptoUtil.sha256(rawRefreshToken);
    const tokenRes = await Database.query(
      `SELECT r.*, 
              u.email as user_email, u.status as user_status, u.is_premium,
              a.email as admin_email, a.role as admin_role, a.is_active as admin_active
       FROM refresh_tokens r
       LEFT JOIN users u ON r.user_id = u.id
       LEFT JOIN administrators a ON r.user_id = a.id
       WHERE r.token_hash = $1 AND r.device_id = $2`,
      [tokenHash, deviceId]
    );

    if (tokenRes.rowCount === 0) {
      throw new UnauthorizedError('Invalid refresh token');
    }

    const tokenRecord = tokenRes.rows[0];

    if (tokenRecord.revoked_at) {
      throw new UnauthorizedError('Refresh token has already been revoked');
    }

    if (new Date(tokenRecord.expires_at) < new Date()) {
      throw new UnauthorizedError('Refresh token has expired');
    }

    if (tokenRecord.user_status === UserStatus.SUSPENDED || tokenRecord.admin_active === false) {
      throw new ForbiddenError('Account is deactivated or suspended');
    }

    // Revoke old token (rotation)
    await Database.query(
      `UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [tokenRecord.id]
    );

    // Issue new pair based on principal type
    let newAccessToken: string;
    if (tokenRecord.admin_email) {
      newAccessToken = this.generateAccessToken({
        sub: tokenRecord.user_id,
        email: tokenRecord.admin_email,
        type: PrincipalType.ADMIN,
        role: tokenRecord.admin_role,
      });
    } else {
      newAccessToken = this.generateAccessToken({
        sub: tokenRecord.user_id,
        email: tokenRecord.user_email,
        type: PrincipalType.USER,
        isPremium: tokenRecord.is_premium,
        deviceId,
      });
    }

    const newRefreshToken = await this.issueRefreshToken(tokenRecord.user_id, deviceId);

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }

  static async logout(userId: string, deviceId: string) {
    await Database.query(
      `UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP 
       WHERE user_id = $1 AND (device_id = $2 OR device_id = 'admin-portal') AND revoked_at IS NULL`,
      [userId, deviceId]
    );

    // Terminate active playback sessions for this device
    await Database.query(
      `UPDATE playback_sessions SET status = $1 
       WHERE user_id = $2 AND device_id = $3 AND status = $4`,
      [PlaybackSessionStatus.TERMINATED, userId, deviceId, PlaybackSessionStatus.ACTIVE]
    );
  }

  // --- Admin Account & User Management ---
  static async updateUserStatus(
    adminId: string,
    targetUserId: string,
    status: UserStatus,
    reason: string | undefined,
    ipAddress: string,
    userAgent?: string
  ) {
    const userRes = await Database.query(`SELECT * FROM users WHERE id = $1`, [targetUserId]);
    if (userRes.rowCount === 0) {
      throw new NotFoundError('User not found');
    }
    const beforeUser = userRes.rows[0];

    await Database.query(
      `UPDATE users SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
      [status, targetUserId]
    );

    if (status === UserStatus.SUSPENDED) {
      // Invalidate all active refresh tokens & playback sessions immediately
      await Database.query(
        `UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND revoked_at IS NULL`,
        [targetUserId]
      );
      await Database.query(
        `UPDATE playback_sessions SET status = $1 WHERE user_id = $2 AND status = $3`,
        [PlaybackSessionStatus.REVOKED, targetUserId, PlaybackSessionStatus.ACTIVE]
      );
    }

    await AuditService.log({
      adminId,
      action: status === UserStatus.SUSPENDED ? AuditAction.USER_SUSPEND : AuditAction.USER_ACTIVATE,
      entityType: AuditEntityType.USER,
      entityId: targetUserId,
      ipAddress,
      userAgent,
      payloadBefore: { status: beforeUser.status },
      payloadAfter: { status, reason },
    });

    return { userId: targetUserId, status };
  }

  static async listUsers(page: number = 1, limit: number = 20, search?: string) {
    const offset = (page - 1) * limit;
    const params: any[] = [];
    let where = '';

    if (search) {
      params.push(`%${search}%`);
      where = `WHERE email ILIKE $1 OR full_name ILIKE $1`;
    }

    const countRes = await Database.query(
      `SELECT COUNT(*) as total FROM users ${where}`,
      params
    );
    const total = parseInt(countRes.rows[0].total, 10);

    params.push(limit, offset);
    const usersRes = await Database.query(
      `SELECT id, email, full_name, status, is_premium, max_concurrent_streams, created_at, updated_at
       FROM users ${where}
       ORDER BY created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    return {
      users: usersRes.rows,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async listAdminAuditLogs(filters: any) {
    return AuditService.listLogs(filters);
  }
}
