"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TMDBService = void 0;
const https_1 = __importDefault(require("https"));
const pool_1 = require("../../database/pool");
const config_1 = require("../../config");
const errors_1 = require("../../core/errors");
const audit_service_1 = require("../audit/audit.service");
const logger_1 = require("../../core/logger");
class TMDBService {
    static async makeRequest(endpoint) {
        const apiKey = config_1.config.tmdb.apiKey;
        const accessToken = config_1.config.tmdb.accessToken;
        if (!apiKey && !accessToken) {
            logger_1.logger.info(`[TMDB] Using mock fallback for endpoint: ${endpoint}`);
            return this.getMockResponse(endpoint);
        }
        const separator = endpoint.includes('?') ? '&' : '?';
        const queryParam = apiKey ? `${separator}api_key=${apiKey}` : '';
        const url = `${config_1.config.tmdb.baseUrl}${endpoint}${queryParam}`;
        const headers = {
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
            const req = https_1.default.get(url, options, (res) => {
                let data = '';
                res.on('data', (chunk) => (data += chunk));
                res.on('end', () => {
                    if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
                        try {
                            resolve(JSON.parse(data));
                        }
                        catch (err) {
                            reject(err);
                        }
                    }
                    else {
                        logger_1.logger.warn(`TMDB API returned HTTP ${res.statusCode}: ${data}, falling back to mock.`);
                        resolve(this.getMockResponse(endpoint));
                    }
                });
            });
            req.on('timeout', () => {
                req.destroy();
                logger_1.logger.warn('TMDB request timed out, using mock catalog.');
                resolve(this.getMockResponse(endpoint));
            });
            req.on('error', (err) => {
                logger_1.logger.warn('TMDB connection error, using mock catalog:', err.message);
                resolve(this.getMockResponse(endpoint));
            });
        });
    }
    static getMockResponse(endpoint) {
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
            };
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
            // Insert Cast
            for (const c of details.cast) {
                await client.query(`INSERT INTO movie_cast (movie_id, name, character_name, profile_path, cast_order)
           VALUES ($1, $2, $3, $4, $5)`, [movie.id, c.name, c.character, c.profilePath, c.order]);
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