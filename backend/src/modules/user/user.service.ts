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

