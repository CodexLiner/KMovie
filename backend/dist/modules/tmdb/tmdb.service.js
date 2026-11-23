"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TMDBService = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const pool_1 = require("../../database/pool");
const config_1 = require("../../config");
const errors_1 = require("../../core/errors");
const audit_service_1 = require("../audit/audit.service");
const logger_1 = require("../../core/logger");
const storage_service_1 = require("../storage/storage.service");
const crypto_1 = require("../../core/crypto");
class TMDBService {
    static async makeRequest(endpoint) {
        const apiKey = config_1.config.tmdb.apiKey;
        const accessToken = config_1.config.tmdb.accessToken;
        if (!apiKey && !accessToken) {
            throw new errors_1.AppError(500, 'TMDB_NOT_CONFIGURED', 'TMDB API credentials are not configured. Please set TMDB_API_KEY or TMDB_ACCESS_TOKEN.');
        }
        const separator = endpoint.includes('?') ? '&' : '?';
        const queryParam = apiKey ? `${separator}api_key=${apiKey}` : '';
        const headers = {
            Accept: 'application/json',
            'User-Agent': 'KMovie-Platform/1.0',
        };
        if (accessToken) {
            headers['Authorization'] = `Bearer ${accessToken}`;
        }
        const primaryHost = config_1.config.tmdb.baseUrl || 'https://api.tmdb.org/3';
        const alternateHost = primaryHost.includes('api.tmdb.org')
            ? 'https://api.themoviedb.org/3'
            : 'https://api.tmdb.org/3';
        const hosts = [primaryHost, alternateHost];
        let lastError = null;
        for (const host of hosts) {
            const url = `${host}${endpoint}${queryParam}`;
            try {
                const response = await fetch(url, {
                    headers,
                    signal: AbortSignal.timeout(10000),
                });
                if (!response.ok) {
                    const errBody = await response.text();
                    let parsedMsg = response.statusText;
                    try {
                        const parsed = JSON.parse(errBody);
                        parsedMsg = parsed.status_message || parsed.message || errBody;
                    }
                    catch { }
                    if (response.status === 404) {
                        throw new errors_1.NotFoundError(`TMDB resource not found: ${parsedMsg}`);
                    }
                    throw new errors_1.AppError(response.status, 'TMDB_API_ERROR', `TMDB API error (${response.status}): ${parsedMsg}`);
                }
                const data = (await response.json());
                return data;
            }
            catch (err) {
                lastError = err;
                if (err instanceof errors_1.NotFoundError || (err instanceof errors_1.AppError && err.statusCode < 500)) {
                    throw err;
                }
                logger_1.logger.warn(`TMDB request to ${host} failed: ${err.message}. Trying fallback host if available...`);
            }
        }
        throw new errors_1.AppError(502, 'TMDB_UNAVAILABLE', `Failed to communicate with TMDB API: ${lastError?.message || 'Network request failed'}`);
    }
    static async downloadOrGenerateAsset(url, subfolder, label, width, height) {
        if (url && process.env.NODE_ENV !== 'test') {
            try {
                const downloaded = await storage_service_1.StorageService.downloadAndSaveImage(url, subfolder);
                return {
                    storageKey: downloaded.storageKey,
                    fileSizeBytes: downloaded.fileSizeBytes,
                    mimeType: 'image/jpeg',
                    sha256: downloaded.sha256,
                };
            }
            catch (e) {
                logger_1.logger.warn(`Failed to download remote asset from ${url}: ${e.message}. Generating local fallback.`);
            }
        }
        const dir = storage_service_1.StorageService.getAbsolutePath(subfolder);
        if (!fs_1.default.existsSync(dir)) {
            fs_1.default.mkdirSync(dir, { recursive: true });
        }
        const token = crypto_1.CryptoUtil.generateRandomToken(8);
        const filename = `asset_${token}.svg`;
        const fullPath = path_1.default.join(dir, filename);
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
        await fs_1.default.promises.writeFile(fullPath, svgContent, 'utf-8');
        const buffer = Buffer.from(svgContent, 'utf-8');
        const storageKey = `${subfolder}/${filename}`;
        return {
            storageKey,
            fileSizeBytes: buffer.length,
            mimeType: 'image/svg+xml',
            sha256: crypto_1.CryptoUtil.sha256(buffer),
        };
    }
    static async searchMovies(query, page = 1) {
        const endpoint = `/search/movie?query=${encodeURIComponent(query)}&page=${page}`;
        const rawData = await this.makeRequest(endpoint);
        const results = rawData.results || [];
        if (results.length === 0)
            return [];
        const tmdbIds = results.map((r) => r.id);
        const existingDb = await pool_1.Database.query(`SELECT external_id FROM movies WHERE external_id = ANY($1)`, [tmdbIds]);
        const importedSet = new Set(existingDb.rows.map((r) => r.external_id));
        return results.map((r) => ({
            tmdbId: r.id,
            title: r.title,
            originalTitle: r.original_title,
            overview: r.overview || '',
            releaseDate: r.release_date || null,
            posterUrl: r.poster_path ? `${config_1.config.tmdb.imageBaseUrl}/w500${r.poster_path}` : null,
            backdropUrl: r.backdrop_path ? `${config_1.config.tmdb.imageBaseUrl}/original${r.backdrop_path}` : null,
            alreadyImported: importedSet.has(r.id),
        }));
    }
    static async getMovieDetails(tmdbId) {
        const raw = await this.makeRequest(`/movie/${tmdbId}?append_to_response=credits`);
        const directorEntry = raw.credits?.crew?.find((c) => c.job === 'Director');
        const cast = (raw.credits?.cast || []).slice(0, 10).map((c) => ({
            name: c.name,
            character: c.character,
            profilePath: c.profile_path ? `${config_1.config.tmdb.imageBaseUrl}/w185${c.profile_path}` : null,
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
            posterUrl: raw.poster_path ? `${config_1.config.tmdb.imageBaseUrl}/w500${raw.poster_path}` : null,
            backdropUrl: raw.backdrop_path ? `${config_1.config.tmdb.imageBaseUrl}/original${raw.backdrop_path}` : null,
            genres: raw.genres || [],
            director: directorEntry ? directorEntry.name : null,
            cast,
        };
    }
    static async importMovie(adminId, tmdbId, ipAddress, userAgent) {
        // 1. Prevent duplicate movie imports
        const existing = await pool_1.Database.query(`SELECT id, title FROM movies WHERE external_id = $1`, [tmdbId]);
        if (existing.rowCount && existing.rowCount > 0) {
            throw new errors_1.ConflictError(`Movie with TMDB ID ${tmdbId} is already imported (${existing.rows[0].title})`);
        }
        // 2. Fetch full metadata
        const details = await this.getMovieDetails(tmdbId);
        // 3. Upsert genres in DB
        const genreDbIds = [];
        for (const g of details.genres) {
            const slug = g.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
            const existingG = await pool_1.Database.query(`SELECT id FROM genres WHERE name ILIKE $1 OR slug = $2`, [g.name, slug]);
            if (existingG.rowCount && existingG.rowCount > 0) {
                genreDbIds.push(existingG.rows[0].id);
            }
            else {
                const gRes = await pool_1.Database.query(`INSERT INTO genres (name, slug) VALUES ($1, $2) RETURNING id`, [g.name, slug]);
                genreDbIds.push(gRes.rows[0].id);
            }
        }
        // 4. Insert Movie in Transaction
        const client = await pool_1.Database.getClient();
        try {
            await client.query('BEGIN');
            const movieInsertRes = await client.query(`INSERT INTO movies 
          (external_id, imdb_id, title, original_title, overview, release_date, 
           runtime_minutes, original_language, director, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'DRAFT')
         RETURNING id, title, status`, [
                details.tmdbId,
                details.imdbId,
                details.title,
                details.originalTitle,
                details.overview,
                details.releaseDate ? new Date(details.releaseDate) : null,
                details.runtimeMinutes,
                details.originalLanguage,
                details.director,
            ]);
            const movie = movieInsertRes.rows[0];
            // Insert Genres association
            for (const gId of genreDbIds) {
                await client.query(`INSERT INTO movie_genres (movie_id, genre_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [movie.id, gId]);
            }
            // Download or generate Poster & Backdrop
            const posterAsset = await this.downloadOrGenerateAsset(details.posterUrl, 'images/posters', details.title, 500, 750);
            const backdropAsset = await this.downloadOrGenerateAsset(details.backdropUrl, 'images/backdrops', details.title, 1280, 720);
            const pAssetRes = await client.query(`INSERT INTO movie_assets (movie_id, asset_type, storage_key, mime_type, file_size_bytes, sha256_checksum)
         VALUES ($1, 'POSTER', $2, $3, $4, $5)
         RETURNING id`, [movie.id, posterAsset.storageKey, posterAsset.mimeType, posterAsset.fileSizeBytes, posterAsset.sha256]);
            const bAssetRes = await client.query(`INSERT INTO movie_assets (movie_id, asset_type, storage_key, mime_type, file_size_bytes, sha256_checksum)
         VALUES ($1, 'BACKDROP', $2, $3, $4, $5)
         RETURNING id`, [movie.id, backdropAsset.storageKey, backdropAsset.mimeType, backdropAsset.fileSizeBytes, backdropAsset.sha256]);
            await client.query(`UPDATE movies SET poster_asset_id = $1, backdrop_asset_id = $2 WHERE id = $3`, [pAssetRes.rows[0].id, bAssetRes.rows[0].id, movie.id]);
            // Insert Cast with local asset keys
            for (const c of details.cast) {
                const castAsset = await this.downloadOrGenerateAsset(c.profilePath, 'images/cast', c.name, 300, 450);
                await client.query(`INSERT INTO movie_cast (movie_id, name, character_name, profile_path, cast_order)
           VALUES ($1, $2, $3, $4, $5)`, [movie.id, c.name, c.character, castAsset.storageKey, c.order]);
            }
            await client.query('COMMIT');
            // 5. Audit Log
            await audit_service_1.AuditService.log({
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
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
    }
    static async refreshMetadata(adminId, movieId, ipAddress, userAgent) {
        const movieRes = await pool_1.Database.query(`SELECT * FROM movies WHERE id = $1`, [movieId]);
        if (movieRes.rowCount === 0) {
            throw new errors_1.NotFoundError('Movie not found');
        }
        const movie = movieRes.rows[0];
        if (!movie.external_id) {
            throw new errors_1.ConflictError('Cannot refresh metadata: Movie is not linked to an external TMDB ID');
        }
        const details = await this.getMovieDetails(movie.external_id);
        await pool_1.Database.query(`UPDATE movies 
       SET title = $1, original_title = $2, overview = $3, runtime_minutes = $4,
           director = $5, imdb_id = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7`, [
            details.title,
            details.originalTitle,
            details.overview,
            details.runtimeMinutes,
            details.director,
            details.imdbId,
            movieId,
        ]);
        await audit_service_1.AuditService.log({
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
    static async compareMetadata(movieId) {
        const movieRes = await pool_1.Database.query(`SELECT * FROM movies WHERE id = $1`, [movieId]);
        if (movieRes.rowCount === 0) {
            throw new errors_1.NotFoundError('Movie not found');
        }
        const movie = movieRes.rows[0];
        if (!movie.external_id) {
            throw new errors_1.ConflictError('Cannot compare metadata: Movie is not linked to an external TMDB ID');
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
exports.TMDBService = TMDBService;
//# sourceMappingURL=tmdb.service.js.map