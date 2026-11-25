import { Database } from '../../database/pool';
import { NotFoundError, ConflictError } from '../../core/errors';
import { MovieFormatUtil } from '../movies/movie-format.util';

export interface CreateCollectionInput {
  title: string;
  slug: string;
  description?: string;
  isFeatured?: boolean;
  displayOrder?: number;
  backdropUrl?: string;
  posterUrl?: string;
  movieIds?: string[];
}

export interface UpdateCollectionInput {
  title?: string;
  slug?: string;
  description?: string;
  isFeatured?: boolean;
  displayOrder?: number;
  backdropUrl?: string;
  posterUrl?: string;
}

export class CollectionService {
  static async createCollection(data: CreateCollectionInput) {
    const res = await Database.query(
      `INSERT INTO collections (title, slug, description, is_featured, display_order, backdrop_url, poster_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (slug) DO UPDATE SET 
         title = EXCLUDED.title,
         description = EXCLUDED.description,
         is_featured = EXCLUDED.is_featured,
         display_order = EXCLUDED.display_order,
         backdrop_url = EXCLUDED.backdrop_url,
         poster_url = EXCLUDED.poster_url,
         updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [
        data.title,
        data.slug,
        data.description || '',
        data.isFeatured || false,
        data.displayOrder || 0,
        data.backdropUrl || null,
        data.posterUrl || null,
      ]
    );

    const collection = res.rows[0];

    // If initial movies were supplied, attach them
    if (data.movieIds && Array.isArray(data.movieIds) && data.movieIds.length > 0) {
      for (let idx = 0; idx < data.movieIds.length; idx++) {
        await this.addMovieToCollection(collection.id, data.movieIds[idx], idx + 1);
      }
    }

    return collection;
  }

  static async updateCollection(id: string, data: UpdateCollectionInput) {
    const existing = await Database.query(`SELECT * FROM collections WHERE id = $1`, [id]);
    if (existing.rowCount === 0) {
      throw new NotFoundError(`Collection with ID '${id}' not found`);
    }

    const current = existing.rows[0];
    const title = data.title !== undefined ? data.title : current.title;
    const slug = data.slug !== undefined ? data.slug : current.slug;
    const description = data.description !== undefined ? data.description : current.description;
    const isFeatured = data.isFeatured !== undefined ? data.isFeatured : current.is_featured;
    const displayOrder = data.displayOrder !== undefined ? data.displayOrder : current.display_order;
    const backdropUrl = data.backdropUrl !== undefined ? data.backdropUrl : current.backdrop_url;
    const posterUrl = data.posterUrl !== undefined ? data.posterUrl : current.poster_url;

    const res = await Database.query(
      `UPDATE collections
       SET title = $1, slug = $2, description = $3, is_featured = $4,
           display_order = $5, backdrop_url = $6, poster_url = $7, updated_at = CURRENT_TIMESTAMP
       WHERE id = $8
       RETURNING *`,
      [title, slug, description, isFeatured, displayOrder, backdropUrl, posterUrl, id]
    );

    return res.rows[0];
  }

  static async deleteCollection(id: string) {
    const existing = await Database.query(`SELECT id, title FROM collections WHERE id = $1`, [id]);
    if (existing.rowCount === 0) {
      throw new NotFoundError(`Collection with ID '${id}' not found`);
    }

    await Database.query(`DELETE FROM collections WHERE id = $1`, [id]);
    return { success: true, message: `Collection '${existing.rows[0].title}' deleted successfully.` };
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

  static async reorderCollectionMovies(collectionId: string, orders: { movieId: string; sortOrder: number }[]) {
    for (const item of orders) {
      await Database.query(
        `UPDATE collection_movies SET sort_order = $1 WHERE collection_id = $2 AND movie_id = $3`,
        [item.sortOrder, collectionId, item.movieId]
      );
    }
    return { message: 'Collection movies reordered successfully' };
  }

  static async listCollections(onlyFeatured: boolean = false) {
    const where = onlyFeatured ? 'WHERE c.is_featured = TRUE' : '';
    const res = await Database.query(
      `SELECT c.*, 
        (SELECT COUNT(*) FROM collection_movies cm WHERE cm.collection_id = c.id) as movie_count,
        COALESCE(
          (
            SELECT json_agg(json_build_object(
              'id', sub.id, 
              'title', sub.title, 
              'posterUrl', sub.poster_url, 
              'backdropUrl', sub.backdrop_url
            ))
            FROM (
              SELECT m.id, m.title,
                     COALESCE(ma_p.storage_key, '/api/v1/storage/asset/' || m.poster_asset_id::text) as poster_url,
                     COALESCE(ma_b.storage_key, '/api/v1/storage/asset/' || m.backdrop_asset_id::text) as backdrop_url
              FROM collection_movies cm
              JOIN movies m ON cm.movie_id = m.id
              LEFT JOIN movie_assets ma_p ON m.poster_asset_id = ma_p.id
              LEFT JOIN movie_assets ma_b ON m.backdrop_asset_id = ma_b.id
              WHERE cm.collection_id = c.id
              ORDER BY cm.sort_order ASC, m.release_date DESC
              LIMIT 6
            ) sub
          ), '[]'::json
        ) as preview_movies
       FROM collections c
       ${where}
       ORDER BY c.display_order ASC, c.created_at DESC`
    );
    return res.rows;
  }

  static async getCollectionWithMovies(slugOrId: string, page: number = 1, limit: number = 50) {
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
      `SELECT COUNT(*) as total FROM collection_movies cm JOIN movies m ON cm.movie_id = m.id WHERE cm.collection_id = $1`,
      [collection.id]
    );
    const total = parseInt(countRes.rows[0].total, 10);

    const moviesRes = await Database.query(
      `SELECT m.*, cm.sort_order,
              COALESCE(ma_p.storage_key, '/api/v1/storage/asset/' || m.poster_asset_id::text) as poster_url,
              COALESCE(ma_b.storage_key, '/api/v1/storage/asset/' || m.backdrop_asset_id::text) as backdrop_url,
              COALESCE(
                (SELECT json_agg(g.name) 
                 FROM movie_genres mg 
                 JOIN genres g ON mg.genre_id = g.id 
                 WHERE mg.movie_id = m.id), '[]'::json
              ) as genres,
              (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count
       FROM movies m
       JOIN collection_movies cm ON m.id = cm.movie_id
       LEFT JOIN movie_assets ma_p ON m.poster_asset_id = ma_p.id
       LEFT JOIN movie_assets ma_b ON m.backdrop_asset_id = ma_b.id
       WHERE cm.collection_id = $1 AND m.status = 'LIVE' AND ${MovieFormatUtil.playableFilterSql('m')}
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
       WHERE m.status = 'LIVE' AND ${MovieFormatUtil.playableFilterSql('m')}
       GROUP BY m.id
       ORDER BY stream_count DESC, m.release_date DESC
       LIMIT $1`,
      [limit]
    );
    return res.rows;
  }

  static async getLatestReleasesRail(limit: number = 10) {
    const res = await Database.query(
      `SELECT * FROM movies m
       WHERE m.status = 'LIVE' AND ${MovieFormatUtil.playableFilterSql('m')} 
       ORDER BY release_date DESC NULLS LAST, published_at DESC 
       LIMIT $1`,
      [limit]
    );
    return res.rows;
  }
}
