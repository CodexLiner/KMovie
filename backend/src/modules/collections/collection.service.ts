import { Database } from '../../database/pool';
import { NotFoundError, ConflictError } from '../../core/errors';

export class CollectionService {
  static async createCollection(data: {
    title: string;
    slug: string;
    description?: string;
    isFeatured?: boolean;
    displayOrder?: number;
  }) {
    const res = await Database.query(
      `INSERT INTO collections (title, slug, description, is_featured, display_order)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title
       RETURNING *`,
      [data.title, data.slug, data.description || '', data.isFeatured || false, data.displayOrder || 0]
    );
    return res.rows[0];
  }

  static async addMovieToCollection(collectionId: string, movieId: string, sortOrder: number = 0) {
    await Database.query(
      `INSERT INTO collection_movies (collection_id, movie_id, sort_order)
       VALUES ($1, $2, $3)
       ON CONFLICT (collection_id, movie_id) DO UPDATE SET sort_order = EXCLUDED.sort_order`,
      [collectionId, movieId, sortOrder]
    );
    return { collectionId, movieId, sortOrder };
  }

  static async removeMovieFromCollection(collectionId: string, movieId: string) {
    await Database.query(
      `DELETE FROM collection_movies WHERE collection_id = $1 AND movie_id = $2`,
      [collectionId, movieId]
    );
    return { message: 'Movie removed from collection' };
  }

  static async listCollections(onlyFeatured: boolean = false) {
    const where = onlyFeatured ? 'WHERE is_featured = TRUE' : '';
    const res = await Database.query(
      `SELECT c.*, 
        (SELECT COUNT(*) FROM collection_movies cm WHERE cm.collection_id = c.id) as movie_count
       FROM collections c
       ${where}
       ORDER BY c.display_order ASC, c.created_at DESC`
    );
    return res.rows;
  }

  static async getCollectionWithMovies(slugOrId: string, page: number = 1, limit: number = 20, userId?: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slugOrId);
    const where = isUuid ? 'id = $1' : 'slug = $1';

    const colRes = await Database.query(
      `SELECT * FROM collections WHERE ${where}`,
      [slugOrId]
    );
    if (colRes.rowCount === 0) {
      throw new NotFoundError(`Collection '${slugOrId}' not found`);
    }

    const collection = colRes.rows[0];
    const offset = (page - 1) * limit;

    const countRes = await Database.query(
      `SELECT COUNT(*) as total FROM collection_movies cm JOIN movies m ON cm.movie_id = m.id WHERE cm.collection_id = $1 AND m.status = 'LIVE'`,
      [collection.id]
    );
    const total = parseInt(countRes.rows[0].total, 10);

    const moviesRes = await Database.query(
      `SELECT m.*, cm.sort_order,
              COALESCE(
                (SELECT json_agg(g.name) 
                 FROM movie_genres mg 
                 JOIN genres g ON mg.genre_id = g.id 
                 WHERE mg.movie_id = m.id), '[]'::json
              ) as genres,
              (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count
       FROM movies m
       JOIN collection_movies cm ON m.id = cm.movie_id
       WHERE cm.collection_id = $1 AND m.status = 'LIVE'
       ORDER BY cm.sort_order ASC, m.release_date DESC
       LIMIT $2 OFFSET $3`,
      [collection.id, limit, offset]
    );

    return {
      collection,
      movies: moviesRes.rows,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  // Dynamic curated rails
  static async getTrendingRail(limit: number = 10) {
    const res = await Database.query(
      `SELECT m.*, COUNT(ps.id) as stream_count
       FROM movies m
       LEFT JOIN playback_sessions ps ON m.id = ps.movie_id 
            AND ps.created_at >= NOW() - INTERVAL '7 days'
       WHERE m.status = 'LIVE'
       GROUP BY m.id
       ORDER BY stream_count DESC, m.release_date DESC
       LIMIT $1`,
      [limit]
    );
    return res.rows;
  }

  static async getLatestReleasesRail(limit: number = 10) {
    const res = await Database.query(
      `SELECT * FROM movies 
       WHERE status = 'LIVE' 
       ORDER BY release_date DESC NULLS LAST, published_at DESC 
       LIMIT $1`,
      [limit]
    );
    return res.rows;
  }
}

