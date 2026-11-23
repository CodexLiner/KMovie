"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserService = void 0;
const pool_1 = require("../../database/pool");
const errors_1 = require("../../core/errors");
class UserService {
    static async getProfile(userId) {
        const res = await pool_1.Database.query(`SELECT id, email, full_name, avatar_url, status, is_premium, max_concurrent_streams, created_at
       FROM users WHERE id = $1`, [userId]);
        if (res.rowCount === 0) {
            throw new errors_1.NotFoundError('User profile not found');
        }
        return res.rows[0];
    }
    static async updateProfile(userId, data) {
        const res = await pool_1.Database.query(`UPDATE users 
       SET full_name = COALESCE($1, full_name),
           avatar_url = COALESCE($2, avatar_url),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING id, email, full_name, avatar_url, is_premium`, [data.fullName ?? null, data.avatarUrl ?? null, userId]);
        return res.rows[0];
    }
    static async getContinueWatching(userId, limit = 10) {
        const res = await pool_1.Database.query(`SELECT wh.last_position_seconds, wh.updated_at as last_watched_at,
              m.id as movie_id, m.title, m.runtime_minutes, m.age_rating, m.is_premium
       FROM watch_history wh
       JOIN movies m ON wh.movie_id = m.id
       WHERE wh.user_id = $1 AND m.status = 'LIVE'
       ORDER BY wh.updated_at DESC
       LIMIT $2`, [userId, limit]);
        return res.rows;
    }
    static async getWatchlist(userId) {
        const res = await pool_1.Database.query(`SELECT wl.created_at as added_at,
              m.id as movie_id, m.title, m.overview, m.release_date, m.runtime_minutes, m.is_premium
       FROM watchlist wl
       JOIN movies m ON wl.movie_id = m.id
       WHERE wl.user_id = $1 AND m.status = 'LIVE'
       ORDER BY wl.created_at DESC`, [userId]);
        return res.rows;
    }
    static async addToWatchlist(userId, movieId) {
        await pool_1.Database.query(`INSERT INTO watchlist (user_id, movie_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [userId, movieId]);
        return { message: 'Added to watchlist', movieId };
    }
    static async removeFromWatchlist(userId, movieId) {
        await pool_1.Database.query(`DELETE FROM watchlist WHERE user_id = $1 AND movie_id = $2`, [userId, movieId]);
        return { message: 'Removed from watchlist', movieId };
    }
    static async getRegisteredDevices(userId) {
        const res = await pool_1.Database.query(`SELECT id, device_id, device_name, device_type, last_active_at, created_at
       FROM devices WHERE user_id = $1
       ORDER BY last_active_at DESC`, [userId]);
        return res.rows;
    }
    static async removeDevice(userId, deviceId) {
        await pool_1.Database.query(`DELETE FROM devices WHERE user_id = $1 AND device_id = $2`, [userId, deviceId]);
        await pool_1.Database.query(`UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND device_id = $2`, [userId, deviceId]);
        await pool_1.Database.query(`UPDATE playback_sessions SET status = 'REVOKED' WHERE user_id = $1 AND device_id = $2 AND status = 'ACTIVE'`, [userId, deviceId]);
        return { message: 'Device removed and sessions revoked' };
    }
}
exports.UserService = UserService;
//# sourceMappingURL=user.service.js.map