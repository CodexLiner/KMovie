import { Database } from '../../database/pool';
import { NotFoundError } from '../../core/errors';

export class UserService {
  static async getProfile(userId: string) {
    const res = await Database.query(
      `SELECT id, email, full_name, avatar_url, status, is_premium, max_concurrent_streams, created_at
       FROM users WHERE id = $1`,
      [userId]
    );
    if (res.rowCount === 0) {
      throw new NotFoundError('User profile not found');
    }
    return res.rows[0];
  }

  static async updateProfile(userId: string, data: { fullName?: string; avatarUrl?: string }) {
    const res = await Database.query(
      `UPDATE users 
       SET full_name = COALESCE($1, full_name),
           avatar_url = COALESCE($2, avatar_url),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING id, email, full_name, avatar_url, is_premium`,
      [data.fullName ?? null, data.avatarUrl ?? null, userId]
    );
    return res.rows[0];
  }

  static async getContinueWatching(userId: string, limit: number = 10) {
    const res = await Database.query(
      `SELECT wh.last_position_seconds, wh.updated_at as last_watched_at,
              m.id as movie_id, m.title, m.runtime_minutes, m.age_rating, m.is_premium
       FROM watch_history wh
       JOIN movies m ON wh.movie_id = m.id
       WHERE wh.user_id = $1 AND m.status = 'LIVE'
       ORDER BY wh.updated_at DESC
       LIMIT $2`,
      [userId, limit]
    );
    return res.rows;
  }

  static async getWatchlist(userId: string) {
    const res = await Database.query(
      `SELECT wl.created_at as added_at,
              m.id as movie_id, m.title, m.overview, m.release_date, m.runtime_minutes, m.is_premium
       FROM watchlist wl
       JOIN movies m ON wl.movie_id = m.id
       WHERE wl.user_id = $1 AND m.status = 'LIVE'
       ORDER BY wl.created_at DESC`,
      [userId]
    );
    return res.rows;
  }

  static async addToWatchlist(userId: string, movieId: string) {
    await Database.query(
      `INSERT INTO watchlist (user_id, movie_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [userId, movieId]
    );
    return { message: 'Added to watchlist', movieId };
  }

  static async removeFromWatchlist(userId: string, movieId: string) {
    await Database.query(
      `DELETE FROM watchlist WHERE user_id = $1 AND movie_id = $2`,
      [userId, movieId]
    );
    return { message: 'Removed from watchlist', movieId };
  }

  static async getRegisteredDevices(userId: string) {
    const res = await Database.query(
      `SELECT id, device_id, device_name, device_type, last_active_at, created_at
       FROM devices WHERE user_id = $1
       ORDER BY last_active_at DESC`,
      [userId]
    );
    return res.rows;
  }

  static async removeDevice(userId: string, deviceId: string) {
    await Database.query(`DELETE FROM devices WHERE user_id = $1 AND device_id = $2`, [userId, deviceId]);
    await Database.query(`UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND device_id = $2`, [userId, deviceId]);
    await Database.query(`UPDATE playback_sessions SET status = 'REVOKED' WHERE user_id = $1 AND device_id = $2 AND status = 'ACTIVE'`, [userId, deviceId]);
    return { message: 'Device removed and sessions revoked' };
  }
}

