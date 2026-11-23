"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CollectionService = void 0;
const pool_1 = require("../../database/pool");
const errors_1 = require("../../core/errors");
class CollectionService {
    static async createCollection(data) {
        const res = await pool_1.Database.query(`INSERT INTO collections (title, slug, description, is_featured, display_order)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title
       RETURNING *`, [data.title, data.slug, data.description || '', data.isFeatured || false, data.displayOrder || 0]);
        return res.rows[0];
    }
    static async addMovieToCollection(collectionId, movieId, sortOrder = 0) {
        await pool_1.Database.query(`INSERT INTO collection_movies (collection_id, movie_id, sort_order)
       VALUES ($1, $2, $3)
       ON CONFLICT (collection_id, movie_id) DO UPDATE SET sort_order = EXCLUDED.sort_order`, [collectionId, movieId, sortOrder]);
        return { collectionId, movieId, sortOrder };
    }
    static async removeMovieFromCollection(collectionId, movieId) {
        await pool_1.Database.query(`DELETE FROM collection_movies WHERE collection_id = $1 AND movie_id = $2`, [collectionId, movieId]);
        return { message: 'Movie removed from collection' };
    }
    static async listCollections(onlyFeatured = false) {
        const where = onlyFeatured ? 'WHERE is_featured = TRUE' : '';
        const res = await pool_1.Database.query(`SELECT c.*, 
        (SELECT COUNT(*) FROM collection_movies cm WHERE cm.collection_id = c.id) as movie_count
       FROM collections c
       ${where}
       ORDER BY c.display_order ASC, c.created_at DESC`);
        return res.rows;
    }
    static async getCollectionWithMovies(slug) {
        const colRes = await pool_1.Database.query(`SELECT * FROM collections WHERE slug = $1`, [slug]);
        if (colRes.rowCount === 0) {
            throw new errors_1.NotFoundError(`Collection '${slug}' not found`);
        }
        const collection = colRes.rows[0];
        const moviesRes = await pool_1.Database.query(`SELECT m.*, cm.sort_order
       FROM movies m
       JOIN collection_movies cm ON m.id = cm.movie_id
       WHERE cm.collection_id = $1 AND m.status = 'LIVE'
       ORDER BY cm.sort_order ASC, m.release_date DESC`, [collection.id]);
        return {
            ...collection,
            movies: moviesRes.rows,
        };
    }
    // Dynamic curated rails
    static async getTrendingRail(limit = 10) {
        const res = await pool_1.Database.query(`SELECT m.*, COUNT(ps.id) as stream_count
       FROM movies m
       LEFT JOIN playback_sessions ps ON m.id = ps.movie_id 
            AND ps.created_at >= NOW() - INTERVAL '7 days'
       WHERE m.status = 'LIVE'
       GROUP BY m.id
       ORDER BY stream_count DESC, m.release_date DESC
       LIMIT $1`, [limit]);
        return res.rows;
    }
    static async getLatestReleasesRail(limit = 10) {
        const res = await pool_1.Database.query(`SELECT * FROM movies 
       WHERE status = 'LIVE' 
       ORDER BY release_date DESC NULLS LAST, published_at DESC 
       LIMIT $1`, [limit]);
        return res.rows;
    }
}
exports.CollectionService = CollectionService;
//# sourceMappingURL=collection.service.js.map