"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const pool_1 = require("../../database/pool");
const crypto_1 = require("../../core/crypto");
const config_1 = require("../../config");
const errors_1 = require("../../core/errors");
const audit_service_1 = require("../audit/audit.service");
const enums_1 = require("../../core/enums");
class AuthService {
    static generateAccessToken(payload) {
        return jsonwebtoken_1.default.sign(payload, config_1.config.jwt.secret, {
            expiresIn: config_1.config.jwt.accessTtl,
        });
    }
    static async issueRefreshToken(userId, deviceId) {
        const rawRefreshToken = crypto_1.CryptoUtil.generateRandomToken(32);
        const tokenHash = crypto_1.CryptoUtil.sha256(rawRefreshToken);
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + config_1.config.jwt.refreshTtlDays);
        await pool_1.Database.query(`INSERT INTO refresh_tokens (user_id, token_hash, device_id, expires_at)
       VALUES ($1, $2, $3, $4)`, [userId, tokenHash, deviceId, expiresAt]);
        return rawRefreshToken;
    }
    // --- Admin Authentication ---
    static async adminLogin(email, pass, ipAddress, userAgent) {
        const adminRes = await pool_1.Database.query(`SELECT * FROM administrators WHERE email = $1`, [email.toLowerCase().trim()]);
        if (adminRes.rowCount === 0) {
            throw new errors_1.UnauthorizedError('Invalid admin email or password');
        }
        const admin = adminRes.rows[0];
        if (!admin.is_active) {
            throw new errors_1.ForbiddenError('Administrator account is deactivated');
        }
        const match = await crypto_1.CryptoUtil.comparePassword(pass, admin.password_hash);
        if (!match) {
            throw new errors_1.UnauthorizedError('Invalid admin email or password');
        }
        await pool_1.Database.query(`UPDATE administrators SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1`, [admin.id]);
        const accessToken = this.generateAccessToken({
            sub: admin.id,
            email: admin.email,
            type: enums_1.PrincipalType.ADMIN,
            role: admin.role,
            deviceId: 'admin-portal',
        });
        const refreshToken = await this.issueRefreshToken(admin.id, 'admin-portal');
        await audit_service_1.AuditService.log({
            adminId: admin.id,
            action: enums_1.AuditAction.ADMIN_LOGIN,
            entityType: enums_1.AuditEntityType.ADMINISTRATOR,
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
    static async userRegister(data) {
        const normalizedEmail = data.email.toLowerCase().trim();
        const existing = await pool_1.Database.query(`SELECT id FROM users WHERE email = $1`, [normalizedEmail]);
        if (existing.rowCount && existing.rowCount > 0) {
            throw new errors_1.ConflictError('An account with this email already exists');
        }
        const passwordHash = await crypto_1.CryptoUtil.hashPassword(data.password);
        const userRes = await pool_1.Database.query(`INSERT INTO users (email, password_hash, full_name, status, is_premium)
       VALUES ($1, $2, $3, $4, FALSE)
       RETURNING id, email, full_name, status, is_premium`, [normalizedEmail, passwordHash, data.fullName || null, enums_1.UserStatus.ACTIVE]);
        const user = userRes.rows[0];
        // Register Device
        await pool_1.Database.query(`INSERT INTO devices (user_id, device_id, device_name, device_type)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, device_id) 
       DO UPDATE SET last_active_at = CURRENT_TIMESTAMP, device_name = $3`, [user.id, data.deviceId, data.deviceName, data.deviceType]);
        const accessToken = this.generateAccessToken({
            sub: user.id,
            email: user.email,
            type: enums_1.PrincipalType.USER,
            isPremium: user.is_premium,
            deviceId: data.deviceId,
        });
        const refreshToken = await this.issueRefreshToken(user.id, data.deviceId);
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
    static async userLogin(data) {
        const normalizedEmail = data.email.toLowerCase().trim();
        const userRes = await pool_1.Database.query(`SELECT * FROM users WHERE email = $1`, [normalizedEmail]);
        if (userRes.rowCount === 0) {
            throw new errors_1.UnauthorizedError('Invalid email or password');
        }
        const user = userRes.rows[0];
        if (user.status === enums_1.UserStatus.SUSPENDED) {
            throw new errors_1.ForbiddenError('Your account has been suspended. Please contact support.');
        }
        const match = await crypto_1.CryptoUtil.comparePassword(data.password, user.password_hash);
        if (!match) {
            throw new errors_1.UnauthorizedError('Invalid email or password');
        }
        // Register / Update Device
        await pool_1.Database.query(`INSERT INTO devices (user_id, device_id, device_name, device_type)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, device_id) 
       DO UPDATE SET last_active_at = CURRENT_TIMESTAMP, device_name = $3`, [user.id, data.deviceId, data.deviceName, data.deviceType]);
        const accessToken = this.generateAccessToken({
            sub: user.id,
            email: user.email,
            type: enums_1.PrincipalType.USER,
            isPremium: user.is_premium,
            deviceId: data.deviceId,
        });
        const refreshToken = await this.issueRefreshToken(user.id, data.deviceId);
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
    static async refreshToken(rawRefreshToken, deviceId) {
        const tokenHash = crypto_1.CryptoUtil.sha256(rawRefreshToken);
        const tokenRes = await pool_1.Database.query(`SELECT r.*, 
              u.email as user_email, u.status as user_status, u.is_premium,
              a.email as admin_email, a.role as admin_role, a.is_active as admin_active
       FROM refresh_tokens r
       LEFT JOIN users u ON r.user_id = u.id
       LEFT JOIN administrators a ON r.user_id = a.id
       WHERE r.token_hash = $1 AND r.device_id = $2`, [tokenHash, deviceId]);
        if (tokenRes.rowCount === 0) {
            throw new errors_1.UnauthorizedError('Invalid refresh token');
        }
        const tokenRecord = tokenRes.rows[0];
        if (tokenRecord.revoked_at) {
            throw new errors_1.UnauthorizedError('Refresh token has already been revoked');
        }
        if (new Date(tokenRecord.expires_at) < new Date()) {
            throw new errors_1.UnauthorizedError('Refresh token has expired');
        }
        if (tokenRecord.user_status === enums_1.UserStatus.SUSPENDED || tokenRecord.admin_active === false) {
            throw new errors_1.ForbiddenError('Account is deactivated or suspended');
        }
        // Revoke old token (rotation)
        await pool_1.Database.query(`UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE id = $1`, [tokenRecord.id]);
        // Issue new pair based on principal type
        let newAccessToken;
        if (tokenRecord.admin_email) {
            newAccessToken = this.generateAccessToken({
                sub: tokenRecord.user_id,
                email: tokenRecord.admin_email,
                type: enums_1.PrincipalType.ADMIN,
                role: tokenRecord.admin_role,
            });
        }
        else {
            newAccessToken = this.generateAccessToken({
                sub: tokenRecord.user_id,
                email: tokenRecord.user_email,
                type: enums_1.PrincipalType.USER,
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
    static async logout(userId, deviceId) {
        await pool_1.Database.query(`UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP 
       WHERE user_id = $1 AND (device_id = $2 OR device_id = 'admin-portal') AND revoked_at IS NULL`, [userId, deviceId]);
        // Terminate active playback sessions for this device
        await pool_1.Database.query(`UPDATE playback_sessions SET status = $1 
       WHERE user_id = $2 AND device_id = $3 AND status = $4`, [enums_1.PlaybackSessionStatus.TERMINATED, userId, deviceId, enums_1.PlaybackSessionStatus.ACTIVE]);
    }
    // --- Admin Account & User Management ---
    static async updateUserStatus(adminId, targetUserId, status, reason, ipAddress, userAgent) {
        const userRes = await pool_1.Database.query(`SELECT * FROM users WHERE id = $1`, [targetUserId]);
        if (userRes.rowCount === 0) {
            throw new errors_1.NotFoundError('User not found');
        }
        const beforeUser = userRes.rows[0];
        await pool_1.Database.query(`UPDATE users SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`, [status, targetUserId]);
        if (status === enums_1.UserStatus.SUSPENDED) {
            // Invalidate all active refresh tokens & playback sessions immediately
            await pool_1.Database.query(`UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND revoked_at IS NULL`, [targetUserId]);
            await pool_1.Database.query(`UPDATE playback_sessions SET status = $1 WHERE user_id = $2 AND status = $3`, [enums_1.PlaybackSessionStatus.REVOKED, targetUserId, enums_1.PlaybackSessionStatus.ACTIVE]);
        }
        await audit_service_1.AuditService.log({
            adminId,
            action: status === enums_1.UserStatus.SUSPENDED ? enums_1.AuditAction.USER_SUSPEND : enums_1.AuditAction.USER_ACTIVATE,
            entityType: enums_1.AuditEntityType.USER,
            entityId: targetUserId,
            ipAddress,
            userAgent,
            payloadBefore: { status: beforeUser.status },
            payloadAfter: { status, reason },
        });
        return { userId: targetUserId, status };
    }
    static async listUsers(page = 1, limit = 20, search) {
        const offset = (page - 1) * limit;
        const params = [];
        let where = '';
        if (search) {
            params.push(`%${search}%`);
            where = `WHERE email ILIKE $1 OR full_name ILIKE $1`;
        }
        const countRes = await pool_1.Database.query(`SELECT COUNT(*) as total FROM users ${where}`, params);
        const total = parseInt(countRes.rows[0].total, 10);
        params.push(limit, offset);
        const usersRes = await pool_1.Database.query(`SELECT id, email, full_name, status, is_premium, max_concurrent_streams, created_at, updated_at
       FROM users ${where}
       ORDER BY created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`, params);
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
    static async listAdminAuditLogs(filters) {
        return audit_service_1.AuditService.listLogs(filters);
    }
}
exports.AuthService = AuthService;
//# sourceMappingURL=auth.service.js.map