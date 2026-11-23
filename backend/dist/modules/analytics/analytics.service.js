"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnalyticsService = void 0;
const pool_1 = require("../../database/pool");
const storage_service_1 = require("../storage/storage.service");
class AnalyticsService {
    static async getOverview() {
        // 1. User counts
        const usersRes = await pool_1.Database.query(`
      SELECT 
        COUNT(*) as total_users,
        COUNT(*) FILTER (WHERE status = 'ACTIVE') as active_users,
        COUNT(*) FILTER (WHERE is_premium = TRUE) as premium_users
      FROM users
    `);
        // 2. Movie counts by status
        const moviesRes = await pool_1.Database.query(`
      SELECT 
        COUNT(*) as total_movies,
        COUNT(*) FILTER (WHERE status = 'LIVE') as live_movies,
        COUNT(*) FILTER (WHERE status = 'PROCESSING') as processing_movies,
        COUNT(*) FILTER (WHERE status = 'DRAFT') as draft_movies,
        COUNT(*) FILTER (WHERE status = 'SCHEDULED') as scheduled_movies
      FROM movies
    `);
        // 3. Playback metrics
        const sessionsRes = await pool_1.Database.query(`
      SELECT 
        COUNT(*) FILTER (WHERE status = 'ACTIVE' AND last_heartbeat_at >= NOW() - INTERVAL '90 seconds') as active_sessions,
        COUNT(*) as total_stream_sessions,
        COUNT(DISTINCT user_id) as unique_viewers,
        COALESCE(SUM(duration_watched_seconds) / 60, 0) as total_watch_duration_minutes,
        COALESCE(AVG(duration_watched_seconds), 0) as avg_watch_duration_seconds
      FROM playback_sessions
    `);
        // 4. Most watched movies (Top 5)
        const topMoviesRes = await pool_1.Database.query(`
      SELECT m.id, m.title, COUNT(ps.id) as total_views,
             COALESCE(SUM(ps.duration_watched_seconds) / 60, 0) as watched_minutes
      FROM movies m
      JOIN playback_sessions ps ON m.id = ps.movie_id
      GROUP BY m.id
      ORDER BY total_views DESC
      LIMIT 5
    `);
        // 5. Popular genres
        const topGenresRes = await pool_1.Database.query(`
      SELECT g.name, COUNT(mg.movie_id) as movie_count
      FROM genres g
      JOIN movie_genres mg ON g.id = mg.genre_id
      GROUP BY g.id
      ORDER BY movie_count DESC
      LIMIT 5
    `);
        // 6. Storage usage
        const storageUsage = await storage_service_1.StorageService.getStorageUsage();
        return {
            users: {
                total: parseInt(usersRes.rows[0].total_users, 10),
                active: parseInt(usersRes.rows[0].active_users, 10),
                premium: parseInt(usersRes.rows[0].premium_users, 10),
            },
            movies: {
                total: parseInt(moviesRes.rows[0].total_movies, 10),
                live: parseInt(moviesRes.rows[0].live_movies, 10),
                processing: parseInt(moviesRes.rows[0].processing_movies, 10),
                scheduled: parseInt(moviesRes.rows[0].scheduled_movies, 10),
                draft: parseInt(moviesRes.rows[0].draft_movies, 10),
            },
            playback: {
                activeStreamsNow: parseInt(sessionsRes.rows[0].active_sessions, 10),
                totalStreamsAllTime: parseInt(sessionsRes.rows[0].total_stream_sessions, 10),
                uniqueViewers: parseInt(sessionsRes.rows[0].unique_viewers, 10),
                totalWatchDurationMinutes: parseInt(sessionsRes.rows[0].total_watch_duration_minutes, 10),
                avgWatchDurationSeconds: Math.round(parseFloat(sessionsRes.rows[0].avg_watch_duration_seconds)),
            },
            topMovies: topMoviesRes.rows,
            topGenres: topGenresRes.rows,
            storage: storageUsage,
        };
    }
}
exports.AnalyticsService = AnalyticsService;
//# sourceMappingURL=analytics.service.js.map