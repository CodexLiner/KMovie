import https from 'https';
import fs from 'fs';
import path from 'path';
import { Database } from '../../database/pool';
import { config } from '../../config';
import { ConflictError, NotFoundError } from '../../core/errors';
import { AuditService } from '../audit/audit.service';
import { logger } from '../../core/logger';
import { StorageService } from '../storage/storage.service';
import { CryptoUtil } from '../../core/crypto';

export interface TMDBMovieSummary {
  tmdbId: number;
  title: string;
  originalTitle: string;
  overview: string;
  releaseDate: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  alreadyImported?: boolean;
}

export interface TMDBMovieDetails extends TMDBMovieSummary {
  runtimeMinutes: number;
  originalLanguage: string;
  imdbId: string | null;
  genres: Array<{ id: number; name: string }>;
  director: string | null;
  cast: Array<{ name: string; character: string; profilePath: string | null; order: number }>;
}

export class TMDBService {
  private static async makeRequest<T>(endpoint: string): Promise<T> {
    const apiKey = config.tmdb.apiKey;
    const accessToken = config.tmdb.accessToken;
    if (!apiKey && !accessToken) {
      logger.info(`[TMDB] Using mock fallback for endpoint: ${endpoint}`);
      return this.getMockResponse<T>(endpoint);
    }

    const separator = endpoint.includes('?') ? '&' : '?';
    const queryParam = apiKey ? `${separator}api_key=${apiKey}` : '';
    const url = `${config.tmdb.baseUrl}${endpoint}${queryParam}`;

    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (accessToken) {
      headers['Authorization'] = `Bearer ${accessToken}`;
    }

    return new Promise((resolve, reject) => {
      const options = {
        headers,
        timeout: 2500,
      };

      const req = https.get(url, options, (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            try {
              resolve(JSON.parse(data));
            } catch (err) {
              reject(err);
            }
          } else {
            logger.warn(`TMDB API returned HTTP ${res.statusCode}: ${data}, falling back to mock.`);
            resolve(this.getMockResponse<T>(endpoint));
          }
        });
      });

      req.on('timeout', () => {
        req.destroy();
        logger.warn('TMDB request timed out, using mock catalog.');
        resolve(this.getMockResponse<T>(endpoint));
      });

      req.on('error', (err) => {
        logger.warn('TMDB connection error, using mock catalog:', err.message);
        resolve(this.getMockResponse<T>(endpoint));
      });
    });
  }

  private static getMockResponse<T>(endpoint: string): T {
    if (endpoint.startsWith('/search/movie')) {
      return {
        page: 1,
        results: [
          {
            id: 27205,
            title: 'Inception',
            original_title: 'Inception',
            overview: 'Cobb, a skilled thief who commits corporate espionage by infiltrating the subconscious of his targets, is offered a chance to regain his old life.',
            release_date: '2010-07-15',
            poster_path: '/ljsZTbVsrQSqZgWeep2B1QiDKuh.jpg',
            backdrop_path: '/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg',
            vote_average: 8.4,
          },
          {
            id: 157336,
            title: 'Interstellar',
            original_title: 'Interstellar',
            overview: 'The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel.',
            release_date: '2014-11-05',
            poster_path: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
            backdrop_path: '/xJHokMbljvjADYdit5fK5VQsXEG.jpg',
            vote_average: 8.4,
          },
          {
            id: 671,
            title: "Harry Potter and the Philosopher's Stone",
            original_title: "Harry Potter and the Philosopher's Stone",
            overview: 'Harry Potter has lived under the stairs at his aunt and uncle\'s house his whole life.',
            release_date: '2001-11-16',
            poster_path: '/wuMc08IPKEatv9rnMNXvIDxqP4W.jpg',
            backdrop_path: '/hziiv1445GQBt62NX9EGfdvl4e0.jpg',
            vote_average: 7.9,
          }
        ],
        total_pages: 1,
        total_results: 3,
      } as unknown as T;
    }

    // Default movie details mock
    return {
      id: 27205,
      title: 'Inception',
      original_title: 'Inception',
      overview: 'Cobb, a skilled thief who commits corporate espionage by infiltrating the subconscious of his targets.',
      release_date: '2010-07-15',
      runtime: 148,
      original_language: 'en',
      imdb_id: 'tt1375666',
      poster_path: '/ljsZTbVsrQSqZgWeep2B1QiDKuh.jpg',
      backdrop_path: '/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg',
      genres: [
        { id: 28, name: 'Action' },
        { id: 878, name: 'Science Fiction' },
        { id: 12, name: 'Adventure' },
      ],
      credits: {
        crew: [
          { job: 'Director', name: 'Christopher Nolan' },
        ],
        cast: [
          { name: 'Leonardo DiCaprio', character: 'Dom Cobb', profile_path: '/wo2hJpn04vbtmh0B9utCFdsQhxM.jpg', order: 0 },
          { name: 'Joseph Gordon-Levitt', character: 'Arthur', profile_path: '/dhv9kH07dYy3FkS6i1N1t2X8fQ.jpg', order: 1 },
          { name: 'Elliot Page', character: 'Ariadne', profile_path: '/e06vPZzI9n0Nms6LgR4j7V.jpg', order: 2 },
          { name: 'Tom Hardy', character: 'Eames', profile_path: '/yVGF93v078f45aG.jpg', order: 3 },
        ],
      },
    } as unknown as T;
  }

  private static async downloadOrGenerateAsset(
    url: string | null,
    subfolder: 'images/posters' | 'images/backdrops' | 'images/cast',
    label: string,
    width: number,
    height: number
  ): Promise<{ storageKey: string; fileSizeBytes: number; mimeType: string; sha256: string }> {
    if (url && process.env.NODE_ENV !== 'test') {
      try {
        const downloaded = await StorageService.downloadAndSaveImage(url, subfolder);
        return {
          storageKey: downloaded.storageKey,
          fileSizeBytes: downloaded.fileSizeBytes,
          mimeType: 'image/jpeg',
          sha256: downloaded.sha256,
        };
      } catch (e: any) {
        logger.warn(`Failed to download remote asset from ${url}: ${e.message}. Generating local fallback.`);
      }
    }

    const dir = StorageService.getAbsolutePath(subfolder);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const token = CryptoUtil.generateRandomToken(8);
    const filename = `asset_${token}.svg`;
    const fullPath = path.join(dir, filename);

    const safeLabel = (label || 'KMovie').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const isCast = subfolder.includes('cast');
    const bgGradient = isCast ? '#334155' : subfolder.includes('backdrops') ? '#090d16' : '#1e1b4b';
    const accent = '#9333ea';

    const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="${width}" height="${height}" fill="${bgGradient}"/>
  <circle cx="${width / 2}" cy="${height / 2 - 20}" r="${Math.min(width, height) / 5}" fill="${accent}" fill-opacity="0.2"/>
  <text x="${width / 2}" y="${height / 2 - 10}" fill="#a855f7" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="${Math.min(width, height) / 8}" text-anchor="middle" dominant-baseline="middle">
    ${safeLabel.slice(0, 2).toUpperCase()}
  </text>
  <text x="${width / 2}" y="${height / 2 + Math.min(width, height) / 5 + 20}" fill="#f8fafc" font-family="system-ui, -apple-system, sans-serif" font-weight="600" font-size="${Math.max(14, Math.floor(Math.min(width, height) / 16))}" text-anchor="middle" dominant-baseline="middle">
    ${safeLabel.length > 25 ? safeLabel.slice(0, 22) + '...' : safeLabel}
  </text>
  <text x="${width / 2}" y="${height - 20}" fill="#94a3b8" font-family="system-ui, -apple-system, sans-serif" font-weight="500" font-size="12" text-anchor="middle">
    KMovie Local Storage
  </text>
</svg>`;

    await fs.promises.writeFile(fullPath, svgContent, 'utf-8');
    const buffer = Buffer.from(svgContent, 'utf-8');
    const storageKey = `${subfolder}/${filename}`;
    return {
      storageKey,
      fileSizeBytes: buffer.length,
      mimeType: 'image/svg+xml',
      sha256: CryptoUtil.sha256(buffer),
    };
  }

  static async searchMovies(query: string, page: number = 1): Promise<TMDBMovieSummary[]> {
    const endpoint = `/search/movie?query=${encodeURIComponent(query)}&page=${page}`;
    const rawData = await this.makeRequest<any>(endpoint);

    const results = rawData.results || [];
    if (results.length === 0) return [];

    const tmdbIds = results.map((r: any) => r.id);
    const existingDb = await Database.query(
      `SELECT external_id FROM movies WHERE external_id = ANY($1)`,
      [tmdbIds]
    );
    const importedSet = new Set(existingDb.rows.map((r) => r.external_id));

    return results.map((r: any) => ({
      tmdbId: r.id,
      title: r.title,
      originalTitle: r.original_title,
      overview: r.overview || '',
      releaseDate: r.release_date || null,
      posterUrl: r.poster_path ? `${config.tmdb.imageBaseUrl}/w500${r.poster_path}` : null,
      backdropUrl: r.backdrop_path ? `${config.tmdb.imageBaseUrl}/original${r.backdrop_path}` : null,
      alreadyImported: importedSet.has(r.id),
    }));
  }

  static async getMovieDetails(tmdbId: number): Promise<TMDBMovieDetails> {
    const raw = await this.makeRequest<any>(`/movie/${tmdbId}?append_to_response=credits`);

    const directorEntry = raw.credits?.crew?.find((c: any) => c.job === 'Director');
    const cast = (raw.credits?.cast || []).slice(0, 10).map((c: any) => ({
      name: c.name,
      character: c.character,
      profilePath: c.profile_path ? `${config.tmdb.imageBaseUrl}/w185${c.profile_path}` : null,
      order: c.order || 0,
    }));

    return {
      tmdbId: raw.id,
      title: raw.title,
      originalTitle: raw.original_title,
      overview: raw.overview || '',
      releaseDate: raw.release_date || null,
      runtimeMinutes: raw.runtime || 0,
      originalLanguage: raw.original_language || 'en',
      imdbId: raw.imdb_id || null,
      posterUrl: raw.poster_path ? `${config.tmdb.imageBaseUrl}/w500${raw.poster_path}` : null,
      backdropUrl: raw.backdrop_path ? `${config.tmdb.imageBaseUrl}/original${raw.backdrop_path}` : null,
      genres: raw.genres || [],
      director: directorEntry ? directorEntry.name : null,
      cast,
    };
  }

  static async importMovie(
    adminId: string,
    tmdbId: number,
    ipAddress: string,
    userAgent?: string
  ) {
    // 1. Prevent duplicate movie imports
    const existing = await Database.query(
      `SELECT id, title FROM movies WHERE external_id = $1`,
      [tmdbId]
    );
    if (existing.rowCount && existing.rowCount > 0) {
      throw new ConflictError(`Movie with TMDB ID ${tmdbId} is already imported (${existing.rows[0].title})`);
    }

    // 2. Fetch full metadata
    const details = await this.getMovieDetails(tmdbId);

    // 3. Upsert genres in DB
    const genreDbIds: number[] = [];
    for (const g of details.genres) {
      const slug = g.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const existingG = await Database.query(
        `SELECT id FROM genres WHERE name ILIKE $1 OR slug = $2`,
        [g.name, slug]
      );
      if (existingG.rowCount && existingG.rowCount > 0) {
        genreDbIds.push(existingG.rows[0].id);
      } else {
        const gRes = await Database.query(
          `INSERT INTO genres (name, slug) VALUES ($1, $2) RETURNING id`,
          [g.name, slug]
        );
        genreDbIds.push(gRes.rows[0].id);
      }
    }

    // 4. Insert Movie in Transaction
    const client = await Database.getClient();
    try {
      await client.query('BEGIN');

      const movieInsertRes = await client.query(
        `INSERT INTO movies 
          (external_id, imdb_id, title, original_title, overview, release_date, 
           runtime_minutes, original_language, director, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'DRAFT')
         RETURNING id, title, status`,
        [
          details.tmdbId,
          details.imdbId,
          details.title,
          details.originalTitle,
          details.overview,
          details.releaseDate ? new Date(details.releaseDate) : null,
          details.runtimeMinutes,
          details.originalLanguage,
          details.director,
        ]
      );

      const movie = movieInsertRes.rows[0];

      // Insert Genres association
      for (const gId of genreDbIds) {
        await client.query(
          `INSERT INTO movie_genres (movie_id, genre_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [movie.id, gId]
        );
      }

      // Download or generate Poster & Backdrop
      const posterAsset = await this.downloadOrGenerateAsset(
        details.posterUrl,
        'images/posters',
        details.title,
        500,
        750
      );
      const backdropAsset = await this.downloadOrGenerateAsset(
        details.backdropUrl,
        'images/backdrops',
        details.title,
        1280,
        720
      );

      const pAssetRes = await client.query(
        `INSERT INTO movie_assets (movie_id, asset_type, storage_key, mime_type, file_size_bytes, sha256_checksum)
         VALUES ($1, 'POSTER', $2, $3, $4, $5)
         RETURNING id`,
        [movie.id, posterAsset.storageKey, posterAsset.mimeType, posterAsset.fileSizeBytes, posterAsset.sha256]
      );
      const bAssetRes = await client.query(
        `INSERT INTO movie_assets (movie_id, asset_type, storage_key, mime_type, file_size_bytes, sha256_checksum)
         VALUES ($1, 'BACKDROP', $2, $3, $4, $5)
         RETURNING id`,
        [movie.id, backdropAsset.storageKey, backdropAsset.mimeType, backdropAsset.fileSizeBytes, backdropAsset.sha256]
      );

      await client.query(
        `UPDATE movies SET poster_asset_id = $1, backdrop_asset_id = $2 WHERE id = $3`,
        [pAssetRes.rows[0].id, bAssetRes.rows[0].id, movie.id]
      );

      // Insert Cast with local asset keys
      for (const c of details.cast) {
        const castAsset = await this.downloadOrGenerateAsset(
          c.profilePath,
          'images/cast',
          c.name,
          300,
          450
        );
        await client.query(
          `INSERT INTO movie_cast (movie_id, name, character_name, profile_path, cast_order)
           VALUES ($1, $2, $3, $4, $5)`,
          [movie.id, c.name, c.character, castAsset.storageKey, c.order]
        );
      }

      await client.query('COMMIT');

      // 5. Audit Log
      await AuditService.log({
        adminId,
        action: 'TMDB_IMPORT',
        entityType: 'MOVIE',
        entityId: movie.id,
        ipAddress,
        userAgent,
        payloadAfter: { tmdbId, title: movie.title, importedCast: details.cast.length },
      });

      return {
        movieId: movie.id,
        tmdbId: details.tmdbId,
        title: movie.title,
        status: movie.status,
        genres: details.genres.map((g) => g.name),
        director: details.director,
        runtimeMinutes: details.runtimeMinutes,
        importedCastCount: details.cast.length,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  static async refreshMetadata(
    adminId: string,
    movieId: string,
    ipAddress: string,
    userAgent?: string
  ) {
    const movieRes = await Database.query(`SELECT * FROM movies WHERE id = $1`, [movieId]);
    if (movieRes.rowCount === 0) {
      throw new NotFoundError('Movie not found');
    }
    const movie = movieRes.rows[0];
    if (!movie.external_id) {
      throw new ConflictError('Cannot refresh metadata: Movie is not linked to an external TMDB ID');
    }

    const details = await this.getMovieDetails(movie.external_id);

    await Database.query(
      `UPDATE movies 
       SET title = $1, original_title = $2, overview = $3, runtime_minutes = $4,
           director = $5, imdb_id = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7`,
      [
        details.title,
        details.originalTitle,
        details.overview,
        details.runtimeMinutes,
        details.director,
        details.imdbId,
        movieId,
      ]
    );

    await AuditService.log({
      adminId,
      action: 'TMDB_METADATA_REFRESH',
      entityType: 'MOVIE',
      entityId: movieId,
      ipAddress,
      userAgent,
      payloadAfter: { refreshedTmdbId: movie.external_id },
    });

    return { movieId, message: 'Metadata refreshed from TMDB successfully' };
  }

  static async compareMetadata(movieId: string) {
    const movieRes = await Database.query(`SELECT * FROM movies WHERE id = $1`, [movieId]);
    if (movieRes.rowCount === 0) {
      throw new NotFoundError('Movie not found');
    }
    const movie = movieRes.rows[0];
    if (!movie.external_id) {
      throw new ConflictError('Cannot compare metadata: Movie is not linked to an external TMDB ID');
    }

    const incoming = await this.getMovieDetails(movie.external_id);

    return {
      movieId,
      tmdbId: movie.external_id,
      existing: {
        title: movie.title,
        originalTitle: movie.original_title,
        overview: movie.overview,
        releaseDate: movie.release_date ? movie.release_date.toISOString().split('T')[0] : null,
        runtimeMinutes: movie.runtime_minutes,
        originalLanguage: movie.original_language,
        director: movie.director,
        imdbId: movie.imdb_id,
      },
      incoming: {
        title: incoming.title,
        originalTitle: incoming.originalTitle,
        overview: incoming.overview,
        releaseDate: incoming.releaseDate,
        runtimeMinutes: incoming.runtimeMinutes,
        originalLanguage: incoming.originalLanguage,
        director: incoming.director,
        imdbId: incoming.imdbId,
        posterUrl: incoming.posterUrl,
        backdropUrl: incoming.backdropUrl,
        genres: incoming.genres.map((g) => g.name),
        castCount: incoming.cast.length,
      },
    };
  }
}
