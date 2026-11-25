import { Database } from '../../database/pool';
import { NotFoundError } from '../../core/errors';
import { MovieFormatUtil, MovieCardDTO } from '../movies/movie-format.util';

export interface WatchProgressInput {
  movieId: string;
  positionSeconds: number;
  durationSeconds?: number;
  completed?: boolean;
}

export class UserMobileService {
  /**
   * Get Continue Watching rail for a user with pagination
   */
  static async getContinueWatching(userId: string, page: number = 1, limit: number = 20) {
    const offset = (page - 1) * limit;

    const countRes = await Database.query(
      `SELECT COUNT(*)
       FROM watch_history wh
       JOIN movies m ON wh.movie_id = m.id
        WHERE wh.user_id = $1
         AND m.status = 'LIVE'
         AND wh.completed = FALSE
         AND wh.last_position_seconds > 10
         AND (
           COALESCE(NULLIF(wh.total_duration_seconds, 0), m.runtime_minutes * 60, 0) = 0 
           OR (wh.last_position_seconds::float / GREATEST(COALESCE(NULLIF(wh.total_duration_seconds, 0), m.runtime_minutes * 60, 1), 1)::float) < 0.90
         )`,
      [userId]
    );

    const total = parseInt(countRes.rows[0].count, 10);
    const totalPages = Math.ceil(total / limit);

    const res = await Database.query(
      `SELECT m.*,
              wh.last_position_seconds,
              wh.total_duration_seconds,
              wh.completed as is_completed,
              wh.episode_id,
              e.episode_number,
              e.title as episode_title,
              s.season_number,
              wh.updated_at as last_watched_at,
              EXISTS (SELECT 1 FROM watchlist wl WHERE wl.user_id = $1 AND wl.movie_id = m.id) as is_in_watchlist
       FROM watch_history wh
       JOIN movies m ON wh.movie_id = m.id
       LEFT JOIN episodes e ON wh.episode_id = e.id
       LEFT JOIN seasons s ON e.season_id = s.id
       WHERE wh.user_id = $1
         AND m.status = 'LIVE'
         AND wh.completed = FALSE
         AND wh.last_position_seconds > 10
         AND (
           COALESCE(NULLIF(wh.total_duration_seconds, 0), m.runtime_minutes * 60, 0) = 0 
           OR (wh.last_position_seconds::float / GREATEST(COALESCE(NULLIF(wh.total_duration_seconds, 0), m.runtime_minutes * 60, 1), 1)::float) < 0.90
         )
       ORDER BY wh.updated_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    const items = res.rows.map((row) => {
      const card = MovieFormatUtil.formatMovieCard(row);
      return {
        ...card,
        isContinueWatching: true,
        lastWatchedAt: row.last_watched_at,
      };
    });

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  /**
   * Update watch progress (heartbeat / pause / stop)
   */
  static async recordWatchProgress(userId: string, input: WatchProgressInput) {
    const { movieId, positionSeconds } = input;
    let { durationSeconds, completed } = input;

    // Check if movie exists
    const movieRes = await Database.query(`SELECT id, runtime_minutes FROM movies WHERE id = $1 AND status = 'LIVE'`, [movieId]);
    if (movieRes.rowCount === 0) {
      throw new NotFoundError('Movie not found or not currently available');
    }

    const movie = movieRes.rows[0];
    if (!durationSeconds || durationSeconds <= 0) {
      durationSeconds = (movie.runtime_minutes || 0) * 60;
    }

    // Auto-mark completed if watched >= 90%
    const ratio = durationSeconds > 0 ? positionSeconds / durationSeconds : 0;
    const isCompleted = completed === true || ratio >= 0.90;

    const res = await Database.query(
      `INSERT INTO watch_history (user_id, movie_id, last_position_seconds, total_duration_seconds, completed, updated_at)
       VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
       ON CONFLICT (user_id, movie_id)
       DO UPDATE SET
         last_position_seconds = EXCLUDED.last_position_seconds,
         total_duration_seconds = GREATEST(watch_history.total_duration_seconds, EXCLUDED.total_duration_seconds),
         completed = EXCLUDED.completed,
         updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [userId, movieId, Math.max(0, positionSeconds), durationSeconds, isCompleted]
    );

    // If substantial watch (> 60s), bump movie view count
    if (positionSeconds > 60) {
      Database.query(`UPDATE movies SET view_count = COALESCE(view_count, 0) + 1 WHERE id = $1`, [movieId]).catch(() => {});
    }

    const row = res.rows[0];
    return {
      movieId: row.movie_id,
      positionSeconds: row.last_position_seconds,
      totalDurationSeconds: row.total_duration_seconds,
      progressPercentage: row.total_duration_seconds > 0 ? Math.min(100, Math.round((row.last_position_seconds / row.total_duration_seconds) * 100)) : 0,
      completed: row.completed,
      updatedAt: row.updated_at,
    };
  }

  /**
   * Remove a movie from continue watching (mark as completed or reset position)
   */
  static async removeFromContinueWatching(userId: string, movieId: string) {
    const res = await Database.query(
      `UPDATE watch_history
       SET completed = TRUE, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $1 AND movie_id = $2
       RETURNING movie_id`,
      [userId, movieId]
    );

    if (res.rowCount === 0) {
      throw new NotFoundError('Item not found in continue watching');
    }

    return { message: 'Removed from continue watching', movieId };
  }

  /**
   * Get user's Watchlist
   */
  static async getWatchlist(userId: string, page: number = 1, limit: number = 20, sort: string = 'added_at_desc') {
    const offset = (page - 1) * limit;

    let orderByClause = 'wl.created_at DESC';
    if (sort === 'release_date_desc') {
      orderByClause = 'm.release_date DESC NULLS LAST';
    } else if (sort === 'title_asc') {
      orderByClause = 'm.title ASC';
    } else if (sort === 'rating_desc') {
      orderByClause = 'm.rating DESC NULLS LAST';
    }

    const countRes = await Database.query(
      `SELECT COUNT(*)
       FROM watchlist wl
       JOIN movies m ON wl.movie_id = m.id
       WHERE wl.user_id = $1 AND m.status = 'LIVE'`,
      [userId]
    );

    const total = parseInt(countRes.rows[0].count, 10);
    const totalPages = Math.ceil(total / limit);

    const res = await Database.query(
      `SELECT m.*,
              wl.created_at as added_at,
              TRUE as is_in_watchlist,
              wh.last_position_seconds,
              wh.total_duration_seconds
       FROM watchlist wl
       JOIN movies m ON wl.movie_id = m.id
       LEFT JOIN watch_history wh ON wh.user_id = $1 AND wh.movie_id = m.id
       WHERE wl.user_id = $1 AND m.status = 'LIVE'
       ORDER BY ${orderByClause}
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    const items = res.rows.map((row) => ({
      ...MovieFormatUtil.formatMovieCard(row),
      movieId: row.id,
      movie_id: row.id,
      addedAt: row.added_at,
    }));

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  /**
   * Add movie to watchlist
   */
  static async addToWatchlist(userId: string, movieId: string) {
    // Validate movie exists and is LIVE
    const movieRes = await Database.query(`SELECT id FROM movies WHERE id = $1 AND status = 'LIVE'`, [movieId]);
    if (movieRes.rowCount === 0) {
      throw new NotFoundError('Movie not found or not published');
    }

    await Database.query(
      `INSERT INTO watchlist (user_id, movie_id, created_at)
       VALUES ($1, $2, CURRENT_TIMESTAMP)
       ON CONFLICT (user_id, movie_id) DO NOTHING`,
      [userId, movieId]
    );

    return { inWatchlist: true, movieId, message: 'Added to watchlist' };
  }

  /**
   * Remove movie from watchlist
   */
  static async removeFromWatchlist(userId: string, movieId: string) {
    const res = await Database.query(`DELETE FROM watchlist WHERE user_id = $1 AND movie_id = $2 RETURNING movie_id`, [userId, movieId]);
    return { inWatchlist: false, movieId, message: 'Removed from watchlist' };
  }

  /**
   * Check single movie watchlist status
   */
  static async checkWatchlistStatus(userId: string, movieId: string) {
    const res = await Database.query(`SELECT created_at FROM watchlist WHERE user_id = $1 AND movie_id = $2`, [userId, movieId]);
    const inWatchlist = (res.rowCount ?? 0) > 0;
    return {
      movieId,
      inWatchlist,
      addedAt: inWatchlist ? res.rows[0].created_at : null,
    };
  }

  /**
   * Like a movie or series
   */
  static async likeMovie(userId: string, movieId: string) {
    const movieRes = await Database.query(`SELECT id FROM movies WHERE id = $1 AND status = 'LIVE'`, [movieId]);
    if (movieRes.rowCount === 0) {
      throw new NotFoundError('Movie not found or not published');
    }

    await Database.query(
      `INSERT INTO movie_likes (user_id, movie_id, created_at)
       VALUES ($1, $2, CURRENT_TIMESTAMP)
       ON CONFLICT (user_id, movie_id) DO NOTHING`,
      [userId, movieId]
    );

    const countRes = await Database.query(`SELECT COUNT(*)::int AS count FROM movie_likes WHERE movie_id = $1`, [movieId]);
    const likeCount = countRes.rows[0]?.count ?? 0;

    return { isLiked: true, movieId, likeCount, message: 'Movie liked' };
  }

  /**
   * Remove like from a movie or series
   */
  static async unlikeMovie(userId: string, movieId: string) {
    await Database.query(`DELETE FROM movie_likes WHERE user_id = $1 AND movie_id = $2`, [userId, movieId]);
    const countRes = await Database.query(`SELECT COUNT(*)::int AS count FROM movie_likes WHERE movie_id = $1`, [movieId]);
    const likeCount = countRes.rows[0]?.count ?? 0;

    return { isLiked: false, movieId, likeCount, message: 'Like removed' };
  }

  /**
   * Check single movie like status
   */
  static async checkLikeStatus(userId: string, movieId: string) {
    const [statusRes, countRes] = await Promise.all([
      Database.query(`SELECT 1 FROM movie_likes WHERE user_id = $1 AND movie_id = $2`, [userId, movieId]),
      Database.query(`SELECT COUNT(*)::int AS count FROM movie_likes WHERE movie_id = $1`, [movieId]),
    ]);
    return {
      movieId,
      isLiked: (statusRes.rowCount ?? 0) > 0,
      likeCount: countRes.rows[0]?.count ?? 0,
    };
  }

  /**
   * Get user's Watch History
   */
  static async getWatchHistory(userId: string, page: number = 1, limit: number = 20) {
    const offset = (page - 1) * limit;

    const countRes = await Database.query(
      `SELECT COUNT(*)
       FROM watch_history wh
       JOIN movies m ON wh.movie_id = m.id
       WHERE wh.user_id = $1 AND m.status = 'LIVE'`,
      [userId]
    );

    const total = parseInt(countRes.rows[0].count, 10);
    const totalPages = Math.ceil(total / limit);

    const res = await Database.query(
      `SELECT m.*,
              wh.last_position_seconds,
              wh.total_duration_seconds,
              wh.completed,
              wh.updated_at as last_watched_at,
              EXISTS (SELECT 1 FROM watchlist wl WHERE wl.user_id = $1 AND wl.movie_id = m.id) as is_in_watchlist
       FROM watch_history wh
       JOIN movies m ON wh.movie_id = m.id
       WHERE wh.user_id = $1 AND m.status = 'LIVE'
       ORDER BY wh.updated_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    const items = res.rows.map((row) => {
      const card = MovieFormatUtil.formatMovieCard(row);
      const pos = row.last_position_seconds || 0;
      const totalSec = row.total_duration_seconds || 1;
      const pct = Math.min(100, Math.round((pos / totalSec) * 100));

      return {
        ...card,
        watchHistory: {
          lastPositionSeconds: pos,
          totalDurationSeconds: totalSec,
          progressPercentage: pct,
          completed: row.completed,
          lastWatchedAt: row.last_watched_at,
        },
      };
    });

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  /**
   * Get watch history for a single movie
   */
  static async getMovieWatchHistory(userId: string, movieId: string) {
    const res = await Database.query(
      `SELECT wh.*, m.title, m.runtime_minutes
       FROM watch_history wh
       JOIN movies m ON wh.movie_id = m.id
       WHERE wh.user_id = $1 AND wh.movie_id = $2`,
      [userId, movieId]
    );

    if (res.rowCount === 0) {
      return {
        movieId,
        hasWatched: false,
        lastPositionSeconds: 0,
        totalDurationSeconds: 0,
        progressPercentage: 0,
        completed: false,
        lastWatchedAt: null,
      };
    }

    const row = res.rows[0];
    const pos = row.last_position_seconds || 0;
    const totalSec = row.total_duration_seconds || (row.runtime_minutes ? row.runtime_minutes * 60 : 1);
    const pct = Math.min(100, Math.round((pos / totalSec) * 100));

    return {
      movieId: row.movie_id,
      hasWatched: true,
      lastPositionSeconds: pos,
      totalDurationSeconds: totalSec,
      progressPercentage: pct,
      completed: row.completed,
      lastWatchedAt: row.updated_at,
    };
  }

  /**
   * Delete single movie from history
   */
  static async removeFromWatchHistory(userId: string, movieId: string) {
    await Database.query(`DELETE FROM watch_history WHERE user_id = $1 AND movie_id = $2`, [userId, movieId]);
    return { message: 'Item removed from watch history', movieId };
  }

  /**
   * Clear all watch history for user
   */
  static async clearWatchHistory(userId: string) {
    const res = await Database.query(`DELETE FROM watch_history WHERE user_id = $1`, [userId]);
    return { message: 'Watch history cleared', deletedCount: res.rowCount || 0 };
  }
}
