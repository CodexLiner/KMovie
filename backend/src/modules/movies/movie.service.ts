import { Database } from '../../database/pool';
import { NotFoundError, ConflictError } from '../../core/errors';
import { AuditService } from '../audit/audit.service';
import { MovieStatus, AuditAction, AuditEntityType } from '../../core/enums';

export interface MovieFilters {
  status?: MovieStatus | string;
  genreSlug?: string;
  language?: string;
  year?: number;
  isFeatured?: boolean;
  isPremium?: boolean;
  search?: string;
  sortBy?: 'created_at' | 'release_date' | 'title';
  sortOrder?: 'ASC' | 'DESC';
  page?: number;
  limit?: number;
}

export class MovieService {
  static async createMovie(
    adminId: string,
    data: any,
    ipAddress: string,
    userAgent?: string
  ) {
    const client = await Database.getClient();
    try {
      await client.query('BEGIN');

      const movieRes = await client.query(
        `INSERT INTO movies 
          (title, original_title, overview, release_date, runtime_minutes, 
           original_language, age_rating, director, imdb_id, is_featured, is_premium, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         RETURNING *`,
        [
          data.title,
          data.originalTitle || data.title,
          data.overview || '',
          data.releaseDate ? new Date(data.releaseDate) : null,
          data.runtimeMinutes || 0,
          data.originalLanguage || 'en',
          data.ageRating || 'PG-13',
          data.director || null,
          data.imdbId || null,
          data.isFeatured || false,
          data.isPremium || false,
          MovieStatus.DRAFT,
        ]
      );

      const movie = movieRes.rows[0];

      if (data.genreIds && data.genreIds.length > 0) {
        for (const gId of data.genreIds) {
          await client.query(
            `INSERT INTO movie_genres (movie_id, genre_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [movie.id, gId]
          );
        }
      }

      await client.query('COMMIT');

      await AuditService.log({
        adminId,
        action: AuditAction.MOVIE_CREATE,
        entityType: AuditEntityType.MOVIE,
        entityId: movie.id,
        ipAddress,
        userAgent,
        payloadAfter: { title: movie.title, isPremium: movie.is_premium },
      });

      return this.getMovieById(movie.id);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  static async getMovieById(id: string, publishedOnly: boolean = false) {
    const movieRes = await Database.query(
      `SELECT m.*, 
        p_asset.storage_key as poster_storage_key,
        b_asset.storage_key as backdrop_storage_key
       FROM movies m
       LEFT JOIN movie_assets p_asset ON m.poster_asset_id = p_asset.id
       LEFT JOIN movie_assets b_asset ON m.backdrop_asset_id = b_asset.id
       WHERE m.id = $1 ${publishedOnly ? `AND m.status = '${MovieStatus.LIVE}'` : ''}`,
      [id]
    );

    if (movieRes.rowCount === 0) {
      throw new NotFoundError('Movie not found');
    }

    const movie = movieRes.rows[0];

    // Fetch genres
    const genresRes = await Database.query(
      `SELECT g.id, g.name, g.slug 
       FROM genres g
       JOIN movie_genres mg ON g.id = mg.genre_id
       WHERE mg.movie_id = $1`,
      [id]
    );

    // Fetch cast
    const castRes = await Database.query(
      `SELECT id, name, character_name, profile_path, cast_order
       FROM movie_cast
       WHERE movie_id = $1
       ORDER BY cast_order ASC`,
      [id]
    );

    // Fetch subtitles
    const subtitlesRes = await Database.query(
      `SELECT id, language_code, label, storage_key, is_default
       FROM subtitles
       WHERE movie_id = $1`,
      [id]
    );

    // Fetch audio tracks
    const audioRes = await Database.query(
      `SELECT id, language_code, label, audio_codec, channels, storage_key, is_default
       FROM audio_tracks
       WHERE movie_id = $1`,
      [id]
    );

    // Fetch renditions (if admin)
    const renditionsRes = await Database.query(
      `SELECT r.id, r.resolution_label, r.width, r.height, r.bitrate_kbps, r.created_at
       FROM video_renditions r
       JOIN video_files vf ON r.video_file_id = vf.id
       WHERE vf.movie_id = $1`,
      [id]
    );

    return {
      ...movie,
      genres: genresRes.rows,
      cast: castRes.rows,
      subtitles: subtitlesRes.rows,
      audioTracks: audioRes.rows,
      renditions: renditionsRes.rows,
    };
  }

  static async updateMovie(
    adminId: string,
    id: string,
    data: any,
    ipAddress: string,
    userAgent?: string
  ) {
    const existing = await this.getMovieById(id);

    const client = await Database.getClient();
    try {
      await client.query('BEGIN');

      await client.query(
        `UPDATE movies
         SET title = COALESCE($1, title),
             original_title = COALESCE($2, original_title),
             overview = COALESCE($3, overview),
             release_date = COALESCE($4, release_date),
             runtime_minutes = COALESCE($5, runtime_minutes),
             original_language = COALESCE($6, original_language),
             age_rating = COALESCE($7, age_rating),
             director = COALESCE($8, director),
             imdb_id = COALESCE($9, imdb_id),
             is_featured = COALESCE($10, is_featured),
             is_premium = COALESCE($11, is_premium),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $12`,
        [
          data.title,
          data.originalTitle,
          data.overview,
          data.releaseDate ? new Date(data.releaseDate) : undefined,
          data.runtimeMinutes,
          data.originalLanguage,
          data.ageRating,
          data.director,
          data.imdbId,
          data.isFeatured,
          data.isPremium,
          id,
        ]
      );

      if (data.genreIds && Array.isArray(data.genreIds)) {
        await client.query(`DELETE FROM movie_genres WHERE movie_id = $1`, [id]);
        for (const gId of data.genreIds) {
          await client.query(
            `INSERT INTO movie_genres (movie_id, genre_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [id, gId]
          );
        }
      }

      await client.query('COMMIT');

      await AuditService.log({
        adminId,
        action: AuditAction.MOVIE_UPDATE,
        entityType: AuditEntityType.MOVIE,
        entityId: id,
        ipAddress,
        userAgent,
        payloadBefore: { title: existing.title, isPremium: existing.is_premium },
        payloadAfter: data,
      });

      return this.getMovieById(id);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  static async deleteMovie(
    adminId: string,
    id: string,
    ipAddress: string,
    userAgent?: string
  ) {
    const existing = await this.getMovieById(id);

    await Database.query(`DELETE FROM movies WHERE id = $1`, [id]);

    await AuditService.log({
      adminId,
      action: AuditAction.MOVIE_DELETE,
      entityType: AuditEntityType.MOVIE,
      entityId: id,
      ipAddress,
      userAgent,
      payloadBefore: { title: existing.title, status: existing.status },
    });

    return { id, message: 'Movie deleted successfully' };
  }

  static async listMovies(filters: MovieFilters, publishedOnly: boolean = false) {
    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const limit = filters.limit && filters.limit > 0 ? filters.limit : 20;
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: any[] = [];

    if (publishedOnly) {
      conditions.push(`m.status = '${MovieStatus.LIVE}'`);
    } else if (filters.status) {
      params.push(filters.status);
      conditions.push(`m.status = $${params.length}`);
    }

    if (filters.genreSlug) {
      params.push(filters.genreSlug);
      conditions.push(`EXISTS (
        SELECT 1 FROM movie_genres mg 
        JOIN genres g ON mg.genre_id = g.id 
        WHERE mg.movie_id = m.id AND g.slug = $${params.length}
      )`);
    }

    if (filters.language) {
      params.push(filters.language);
      conditions.push(`m.original_language = $${params.length}`);
    }

    if (filters.year) {
      params.push(filters.year);
      conditions.push(`EXTRACT(YEAR FROM m.release_date) = $${params.length}`);
    }

    if (filters.isFeatured !== undefined) {
      params.push(filters.isFeatured);
      conditions.push(`m.is_featured = $${params.length}`);
    }

    if (filters.isPremium !== undefined) {
      params.push(filters.isPremium);
      conditions.push(`m.is_premium = $${params.length}`);
    }

    if (filters.search) {
      params.push(`%${filters.search}%`);
      conditions.push(`(m.title ILIKE $${params.length} OR m.director ILIKE $${params.length})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sortBy = filters.sortBy || 'created_at';
    const sortOrder = filters.sortOrder === 'ASC' ? 'ASC' : 'DESC';

    const countRes = await Database.query(
      `SELECT COUNT(*) as total FROM movies m ${whereClause}`,
      params
    );
    const total = parseInt(countRes.rows[0].total, 10);

    params.push(limit, offset);
    const moviesRes = await Database.query(
      `SELECT m.*,
        (SELECT json_agg(json_build_object('id', g.id, 'name', g.name, 'slug', g.slug))
         FROM genres g JOIN movie_genres mg ON g.id = mg.genre_id WHERE mg.movie_id = m.id
        ) as genres
       FROM movies m
       ${whereClause}
       ORDER BY m.${sortBy} ${sortOrder}
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    return {
      movies: moviesRes.rows,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Subtitles & Audio
  static async addSubtitle(movieId: string, data: any) {
    const res = await Database.query(
      `INSERT INTO subtitles (movie_id, language_code, label, storage_key, is_default)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [movieId, data.languageCode, data.label, data.storageKey, data.isDefault || false]
    );
    return res.rows[0];
  }

  static async addAudioTrack(movieId: string, data: any) {
    const res = await Database.query(
      `INSERT INTO audio_tracks (movie_id, language_code, label, audio_codec, channels, storage_key, is_default)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [movieId, data.languageCode, data.label, data.audioCodec || 'aac', data.channels || 2, data.storageKey, data.isDefault || false]
    );
    return res.rows[0];
  }
}
