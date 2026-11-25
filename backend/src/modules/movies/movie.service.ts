import fs from 'fs';
import { Database } from '../../database/pool';
import { NotFoundError, ConflictError } from '../../core/errors';
import { AuditService } from '../audit/audit.service';
import { MovieStatus, AuditAction, AuditEntityType } from '../../core/enums';
import { PublishingService } from '../publishing/publishing.service';
import { StorageService } from '../storage/storage.service';

export interface MovieFilters {
  status?: MovieStatus | string;
  contentType?: 'MOVIE' | 'SERIES' | string;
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
       WHERE vf.movie_id = $1
       ORDER BY r.height DESC`,
      [id]
    );

    // Fetch latest master video file
    const videoFileRes = await Database.query(
      `SELECT id, original_filename, file_size_bytes, duration_seconds, width, height, 
              video_codec, audio_codec, bitrate_kbps, frame_rate, created_at
       FROM video_files
       WHERE movie_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [id]
    );

    // Fetch video version history
    const videoVersionsRes = await Database.query(
      `SELECT vf.id, vf.original_filename, vf.file_size_bytes, vf.duration_seconds, 
              vf.width, vf.height, vf.created_at,
              (SELECT COUNT(*) FROM video_renditions vr WHERE vr.video_file_id = vf.id) as rendition_count
       FROM video_files vf
       WHERE vf.movie_id = $1
       ORDER BY vf.created_at DESC`,
      [id]
    );

    // Fetch latest processing job
    const jobRes = await Database.query(
      `SELECT id, status, progress_percentage, current_stage, retry_count, 
              logs, error_message, started_at, finished_at, created_at, updated_at
       FROM processing_jobs
       WHERE movie_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [id]
    );

    // Fetch seasons and episodes (if series)
    let seasons: any[] = [];
    if (movie.content_type === 'SERIES') {
      const seasonsRes = await Database.query(
        `SELECT s.*, 
          COALESCE((
            SELECT json_agg(json_build_object(
              'id', e.id,
              'season_id', e.season_id,
              'episode_number', e.episode_number,
              'title', e.title,
              'overview', e.overview,
              'runtime_minutes', e.runtime_minutes,
              'still_storage_key', e.still_storage_key,
              'video_file_id', e.video_file_id,
              'air_date', e.air_date,
              'status', e.status
            ) ORDER BY e.episode_number ASC)
            FROM episodes e 
            WHERE e.season_id = s.id
          ), '[]'::json) as episodes
         FROM seasons s
         WHERE s.series_id = $1
         ORDER BY s.season_number ASC`,
        [id]
      );
      seasons = seasonsRes.rows;
    }

    return {
      ...movie,
      genres: genresRes.rows,
      cast: castRes.rows,
      subtitles: subtitlesRes.rows,
      audioTracks: audioRes.rows,
      renditions: renditionsRes.rows,
      videoFile: videoFileRes.rowCount ? videoFileRes.rows[0] : null,
      videoVersions: videoVersionsRes.rows,
      latestProcessingJob: jobRes.rowCount ? jobRes.rows[0] : null,
      seasons,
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
          data.title ?? null,
          data.originalTitle ?? null,
          data.overview ?? null,
          data.releaseDate ? new Date(data.releaseDate) : null,
          data.runtimeMinutes ?? null,
          data.originalLanguage ?? null,
          data.ageRating ?? null,
          data.director ?? null,
          data.imdbId ?? null,
          data.isFeatured !== undefined ? data.isFeatured : null,
          data.isPremium !== undefined ? data.isPremium : null,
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

      if (data.cast && Array.isArray(data.cast)) {
        await client.query(`DELETE FROM movie_cast WHERE movie_id = $1`, [id]);
        for (let i = 0; i < data.cast.length; i++) {
          const c = data.cast[i];
          await client.query(
            `INSERT INTO movie_cast (movie_id, name, character_name, profile_path, cast_order)
             VALUES ($1, $2, $3, $4, $5)`,
            [id, c.name, c.characterName || c.character_name || '', c.profilePath || c.profile_path || null, c.order !== undefined ? c.order : i]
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

    if (filters.contentType) {
      params.push(filters.contentType);
      conditions.push(`m.content_type = $${params.length}`);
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
    const ALLOWED_SORT_COLUMNS: Record<string, string> = {
      created_at: 'created_at',
      release_date: 'release_date',
      title: 'title',
      runtime_minutes: 'runtime_minutes',
      published_at: 'published_at',
    };
    const sortBy = (filters.sortBy && ALLOWED_SORT_COLUMNS[filters.sortBy]) || 'created_at';
    const sortOrder = filters.sortOrder === 'ASC' ? 'ASC' : 'DESC';

    const countRes = await Database.query(
      `SELECT COUNT(*) as total FROM movies m ${whereClause}`,
      params
    );
    const total = parseInt(countRes.rows[0].total, 10);

    params.push(limit, offset);
    const moviesRes = await Database.query(
      `SELECT m.*,
        p_asset.storage_key as poster_storage_key,
        b_asset.storage_key as backdrop_storage_key,
        (SELECT json_agg(json_build_object('id', g.id, 'name', g.name, 'slug', g.slug))
         FROM genres g JOIN movie_genres mg ON g.id = mg.genre_id WHERE mg.movie_id = m.id
        ) as genres
       FROM movies m
       LEFT JOIN movie_assets p_asset ON m.poster_asset_id = p_asset.id
       LEFT JOIN movie_assets b_asset ON m.backdrop_asset_id = b_asset.id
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
    let storageKey = data.storageKey;
    if (!storageKey && data.content) {
      storageKey = `subtitles/sub_${movieId}_${Date.now()}.vtt`;
      const absPath = StorageService.getAbsolutePath(storageKey);
      await fs.promises.writeFile(absPath, data.content, 'utf8');
    }

    if (data.isDefault) {
      await Database.query(`UPDATE subtitles SET is_default = false WHERE movie_id = $1`, [movieId]);
    }

    const res = await Database.query(
      `INSERT INTO subtitles (movie_id, language_code, label, storage_key, is_default)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [movieId, data.languageCode, data.label, storageKey || `subtitles/${movieId}_${data.languageCode}.vtt`, data.isDefault || false]
    );
    return res.rows[0];
  }

  static async deleteSubtitle(movieId: string, subtitleId: string) {
    const res = await Database.query(
      `DELETE FROM subtitles WHERE id = $1 AND movie_id = $2 RETURNING *`,
      [subtitleId, movieId]
    );
    if (res.rowCount === 0) throw new NotFoundError('Subtitle not found');
    return { id: subtitleId, message: 'Subtitle removed successfully' };
  }

  static async setDefaultSubtitle(movieId: string, subtitleId: string) {
    await Database.query(`UPDATE subtitles SET is_default = false WHERE movie_id = $1`, [movieId]);
    const res = await Database.query(
      `UPDATE subtitles SET is_default = true WHERE id = $1 AND movie_id = $2 RETURNING *`,
      [subtitleId, movieId]
    );
    if (res.rowCount === 0) throw new NotFoundError('Subtitle not found');
    return res.rows[0];
  }

  static async addAudioTrack(movieId: string, data: any) {
    if (data.isDefault) {
      await Database.query(`UPDATE audio_tracks SET is_default = false WHERE movie_id = $1`, [movieId]);
    }
    const res = await Database.query(
      `INSERT INTO audio_tracks (movie_id, language_code, label, audio_codec, channels, storage_key, is_default)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [movieId, data.languageCode, data.label, data.audioCodec || 'aac', data.channels || 2, data.storageKey, data.isDefault || false]
    );
    return res.rows[0];
  }

  static async deleteAudioTrack(movieId: string, audioId: string) {
    const res = await Database.query(
      `DELETE FROM audio_tracks WHERE id = $1 AND movie_id = $2 RETURNING *`,
      [audioId, movieId]
    );
    if (res.rowCount === 0) throw new NotFoundError('Audio track not found');
    return { id: audioId, message: 'Audio track removed successfully' };
  }

  static async setDefaultAudioTrack(movieId: string, audioId: string) {
    await Database.query(`UPDATE audio_tracks SET is_default = false WHERE movie_id = $1`, [movieId]);
    const res = await Database.query(
      `UPDATE audio_tracks SET is_default = true WHERE id = $1 AND movie_id = $2 RETURNING *`,
      [audioId, movieId]
    );
    if (res.rowCount === 0) throw new NotFoundError('Audio track not found');
    return res.rows[0];
  }

  static async duplicateMovie(adminId: string, movieId: string, ipAddress: string, userAgent?: string) {
    const original = await this.getMovieById(movieId);
    const newTitle = `Copy of ${original.title}`.slice(0, 300);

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
          newTitle,
          original.original_title,
          original.overview,
          original.release_date,
          original.runtime_minutes,
          original.original_language,
          original.age_rating,
          original.director,
          original.imdb_id,
          false,
          original.is_premium,
          MovieStatus.DRAFT,
        ]
      );
      const newMovie = movieRes.rows[0];

      // Copy genres
      if (original.genres && original.genres.length > 0) {
        for (const g of original.genres) {
          await client.query(
            `INSERT INTO movie_genres (movie_id, genre_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [newMovie.id, g.id]
          );
        }
      }

      // Copy cast
      if (original.cast && original.cast.length > 0) {
        for (const c of original.cast) {
          await client.query(
            `INSERT INTO movie_cast (movie_id, name, character_name, profile_path, cast_order)
             VALUES ($1, $2, $3, $4, $5)`,
            [newMovie.id, c.name, c.character_name, c.profile_path, c.cast_order]
          );
        }
      }

      await client.query('COMMIT');

      await AuditService.log({
        adminId,
        action: AuditAction.MOVIE_CREATE,
        entityType: AuditEntityType.MOVIE,
        entityId: newMovie.id,
        ipAddress,
        userAgent,
        payloadAfter: { title: newMovie.title, duplicatedFrom: movieId },
      });

      return this.getMovieById(newMovie.id);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  static async bulkAction(
    adminId: string,
    action: 'PUBLISH' | 'UNPUBLISH' | 'ARCHIVE' | 'DELETE',
    movieIds: string[],
    reason?: string,
    ipAddress: string = '127.0.0.1',
    userAgent?: string
  ) {
    const results: Array<{ id: string; success: boolean; error?: string }> = [];

    for (const id of movieIds) {
      try {
        if (action === 'PUBLISH') {
          await PublishingService.publishNow(adminId, id, ipAddress, userAgent);
        } else if (action === 'UNPUBLISH') {
          await PublishingService.unpublishNow(adminId, id, reason || 'Bulk unpublish', ipAddress, userAgent);
        } else if (action === 'ARCHIVE') {
          await PublishingService.archiveMovie(adminId, id, ipAddress, userAgent);
        } else if (action === 'DELETE') {
          await this.deleteMovie(adminId, id, ipAddress, userAgent);
        }
        results.push({ id, success: true });
      } catch (err: any) {
        results.push({ id, success: false, error: err.message });
      }
    }

    return {
      action,
      total: movieIds.length,
      succeeded: results.filter((r) => r.success).length,
      failed: results.filter((r) => !r.success).length,
      details: results,
    };
  }

  static async getGenres() {
    const res = await Database.query(`SELECT id, name, slug FROM genres ORDER BY name ASC`);
    return res.rows;
  }

  static async uploadMovieImage(
    adminId: string,
    movieId: string,
    type: 'poster' | 'backdrop',
    base64Data: string,
    ipAddress: string,
    userAgent?: string
  ) {
    const movie = await this.getMovieById(movieId);
    const assetType = type === 'poster' ? 'POSTER' : 'BACKDROP';
    const subfolder = type === 'poster' ? 'images/posters' : 'images/backdrops';

    let ext = 'jpg';
    if (base64Data.includes('data:image/png')) ext = 'png';
    else if (base64Data.includes('data:image/webp')) ext = 'webp';

    const saved = await StorageService.saveBase64Image(base64Data, subfolder, ext);

    const client = await Database.getClient();
    try {
      await client.query('BEGIN');

      const assetRes = await client.query(
        `INSERT INTO movie_assets (movie_id, asset_type, storage_key, mime_type, file_size_bytes, sha256_checksum)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [movieId, assetType, saved.storageKey, `image/${ext}`, saved.fileSizeBytes, saved.sha256]
      );
      const assetId = assetRes.rows[0].id;

      if (type === 'poster') {
        await client.query(`UPDATE movies SET poster_asset_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`, [assetId, movieId]);
      } else {
        await client.query(`UPDATE movies SET backdrop_asset_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`, [assetId, movieId]);
      }

      await client.query('COMMIT');

      await AuditService.log({
        adminId,
        action: AuditAction.MOVIE_UPDATE,
        entityType: AuditEntityType.MOVIE,
        entityId: movieId,
        ipAddress,
        userAgent,
        payloadAfter: { [type]: saved.storageKey, assetId },
      });

      return {
        assetId,
        storageKey: saved.storageKey,
        publicUrl: saved.publicUrl,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  // ==================== SERIES SEASONS & EPISODES CRUD ====================

  static async createSeason(
    seriesId: string,
    data: { seasonNumber: number; title?: string; overview?: string; airDate?: string }
  ) {
    const res = await Database.query(
      `INSERT INTO seasons (series_id, season_number, title, overview, air_date)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        seriesId,
        data.seasonNumber,
        data.title || `Season ${data.seasonNumber}`,
        data.overview || null,
        data.airDate ? new Date(data.airDate) : null,
      ]
    );
    await Database.query(
      `UPDATE movies SET total_seasons = (SELECT COUNT(*) FROM seasons WHERE series_id = $1) WHERE id = $1`,
      [seriesId]
    );
    return res.rows[0];
  }

  static async updateSeason(
    seriesId: string,
    seasonId: string,
    data: { seasonNumber?: number; title?: string; overview?: string | null; airDate?: string | null }
  ) {
    const existingRes = await Database.query(
      `SELECT * FROM seasons WHERE id = $1 AND series_id = $2`,
      [seasonId, seriesId]
    );
    if (!existingRes.rowCount) {
      throw new NotFoundError('Season not found');
    }
    const cur = existingRes.rows[0];

    const res = await Database.query(
      `UPDATE seasons
       SET season_number = $1, title = $2, overview = $3, air_date = $4
       WHERE id = $5 AND series_id = $6
       RETURNING *`,
      [
        data.seasonNumber ?? cur.season_number,
        data.title ?? cur.title,
        data.overview !== undefined ? data.overview : cur.overview,
        data.airDate !== undefined ? (data.airDate ? new Date(data.airDate) : null) : cur.air_date,
        seasonId,
        seriesId,
      ]
    );
    return res.rows[0];
  }

  static async deleteSeason(seriesId: string, seasonId: string) {
    const res = await Database.query(
      `DELETE FROM seasons WHERE id = $1 AND series_id = $2 RETURNING id`,
      [seasonId, seriesId]
    );
    if (!res.rowCount) {
      throw new NotFoundError('Season not found');
    }
    await Database.query(
      `UPDATE movies
       SET total_seasons = (SELECT COUNT(*) FROM seasons WHERE series_id = $1),
           total_episodes = (SELECT COUNT(*) FROM episodes WHERE series_id = $1)
       WHERE id = $1`,
      [seriesId]
    );
    return { message: 'Season deleted successfully' };
  }

  static async createEpisode(
    seriesId: string,
    seasonId: string,
    data: {
      episodeNumber: number;
      title: string;
      overview?: string;
      runtimeMinutes?: number;
      stillStorageKey?: string;
      airDate?: string;
      status?: string;
    }
  ) {
    const res = await Database.query(
      `INSERT INTO episodes (series_id, season_id, episode_number, title, overview, runtime_minutes, still_storage_key, air_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        seriesId,
        seasonId,
        data.episodeNumber,
        data.title,
        data.overview || null,
        data.runtimeMinutes ?? null,
        data.stillStorageKey || null,
        data.airDate ? new Date(data.airDate) : null,
        data.status || 'DRAFT',
      ]
    );
    await this.syncSeriesCounts(seriesId, seasonId);
    return res.rows[0];
  }

  static async updateEpisode(
    seriesId: string,
    episodeId: string,
    data: {
      episodeNumber?: number;
      title?: string;
      overview?: string | null;
      runtimeMinutes?: number | null;
      stillStorageKey?: string | null;
      airDate?: string | null;
      status?: string;
    }
  ) {
    const existingRes = await Database.query(
      `SELECT * FROM episodes WHERE id = $1 AND series_id = $2`,
      [episodeId, seriesId]
    );
    if (!existingRes.rowCount) {
      throw new NotFoundError('Episode not found');
    }
    const cur = existingRes.rows[0];

    const res = await Database.query(
      `UPDATE episodes
       SET episode_number = $1,
           title = $2,
           overview = $3,
           runtime_minutes = $4,
           still_storage_key = $5,
           air_date = $6,
           status = $7
       WHERE id = $8 AND series_id = $9
       RETURNING *`,
      [
        data.episodeNumber ?? cur.episode_number,
        data.title ?? cur.title,
        data.overview !== undefined ? data.overview : cur.overview,
        data.runtimeMinutes !== undefined ? data.runtimeMinutes : cur.runtime_minutes,
        data.stillStorageKey !== undefined ? data.stillStorageKey : cur.still_storage_key,
        data.airDate !== undefined ? (data.airDate ? new Date(data.airDate) : null) : cur.air_date,
        data.status ?? cur.status,
        episodeId,
        seriesId,
      ]
    );
    return res.rows[0];
  }

  static async deleteEpisode(seriesId: string, episodeId: string) {
    const res = await Database.query(
      `DELETE FROM episodes WHERE id = $1 AND series_id = $2 RETURNING season_id`,
      [episodeId, seriesId]
    );
    if (!res.rowCount) {
      throw new NotFoundError('Episode not found');
    }
    await this.syncSeriesCounts(seriesId, res.rows[0].season_id);
    return { message: 'Episode deleted successfully' };
  }

  private static async syncSeriesCounts(seriesId: string, seasonId: string) {
    await Database.query(
      `UPDATE seasons SET episode_count = (SELECT COUNT(*) FROM episodes WHERE season_id = $1) WHERE id = $1`,
      [seasonId]
    );
    await Database.query(
      `UPDATE movies
       SET total_seasons = (SELECT COUNT(*) FROM seasons WHERE series_id = $1),
           total_episodes = (SELECT COUNT(*) FROM episodes WHERE series_id = $1)
       WHERE id = $1`,
      [seriesId]
    );
  }
}
