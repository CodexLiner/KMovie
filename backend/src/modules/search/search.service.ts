import { Database } from '../../database/pool';
import { MovieFormatUtil, MovieCardDTO } from '../movies/movie-format.util';
import { RecommendationService } from '../recommendations/recommendation.service';

export interface SearchFilters {
  query?: string;
  genre?: string;
  language?: string;
  releaseYear?: number;
  minimumRating?: number;
  isPremium?: boolean;
  sortBy?: 'relevance' | 'rating' | 'release_date' | 'popularity' | 'created_at';
  page?: number;
  limit?: number;
}

export interface SearchSuggestionsDTO {
  query: string;
  suggestions?: { text: string; type: string; id?: string; slug?: string }[];
  titles: { id: string; title: string; posterUrl: string | null; releaseYear: number | null }[];
  actors: { name: string; movieCount: number }[];
  directors: { name: string; movieCount: number }[];
  genres: { id: number; name: string; slug: string }[];
}

export class SearchService {
  /**
   * Multi-entity search with filtering and relevance ranking.
   */
  static async searchMovies(
    filters: SearchFilters,
    userId?: string
  ): Promise<{ items: MovieCardDTO[]; total: number; page: number; totalPages: number }> {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(50, Math.max(1, filters.limit || 20));
    const offset = (page - 1) * limit;

    const userContext = await RecommendationService.getUserContext(userId);

    const conditions: string[] = ["m.status = 'LIVE'", MovieFormatUtil.playableFilterSql('m')];
    const params: any[] = [];
    let pIdx = 1;

    let orderClause = 'm.rating DESC, m.release_date DESC';

    if (filters.query && filters.query.trim()) {
      const q = filters.query.trim();
      params.push(`%${q}%`);
      const paramLikeIdx = pIdx++;

      // Multi-entity match: title, original_title, overview, director, cast, or genre
      conditions.push(`(
        m.title ILIKE $${paramLikeIdx} OR
        m.original_title ILIKE $${paramLikeIdx} OR
        m.overview ILIKE $${paramLikeIdx} OR
        m.director ILIKE $${paramLikeIdx} OR
        EXISTS (SELECT 1 FROM movie_cast mc WHERE mc.movie_id = m.id AND mc.name ILIKE $${paramLikeIdx}) OR
        EXISTS (SELECT 1 FROM movie_genres mg JOIN genres g ON mg.genre_id = g.id WHERE mg.movie_id = m.id AND g.name ILIKE $${paramLikeIdx})
      )`);

      // Relevance ranking
      const safeEscaped = q.replace(/'/g, "''");
      orderClause = `
        CASE 
          WHEN LOWER(m.title) = LOWER('${safeEscaped}') THEN 1
          WHEN LOWER(m.title) LIKE LOWER('${safeEscaped}') || '%' THEN 2
          WHEN LOWER(m.title) LIKE '%' || LOWER('${safeEscaped}') || '%' THEN 3
          WHEN LOWER(m.director) LIKE '%' || LOWER('${safeEscaped}') || '%' THEN 4
          ELSE 5
        END ASC, m.rating DESC, m.release_date DESC
      `;
    }

    if (filters.genre) {
      params.push(filters.genre);
      conditions.push(`EXISTS (
        SELECT 1 FROM movie_genres mg 
        JOIN genres g ON mg.genre_id = g.id 
        WHERE mg.movie_id = m.id AND (g.slug = $${pIdx} OR g.name ILIKE $${pIdx})
      )`);
      pIdx++;
    }

    if (filters.language) {
      params.push(filters.language.toLowerCase());
      conditions.push(`LOWER(m.original_language) = $${pIdx}`);
      pIdx++;
    }

    if (filters.releaseYear) {
      params.push(filters.releaseYear);
      conditions.push(`EXTRACT(YEAR FROM m.release_date) = $${pIdx}`);
      pIdx++;
    }

    if (filters.minimumRating) {
      params.push(filters.minimumRating);
      conditions.push(`m.rating >= $${pIdx}`);
      pIdx++;
    }

    if (filters.isPremium !== undefined) {
      params.push(filters.isPremium);
      conditions.push(`m.is_premium = $${pIdx}`);
      pIdx++;
    }

    // Explicit sorting override if requested
    if (filters.sortBy) {
      switch (filters.sortBy) {
        case 'rating':
          orderClause = 'm.rating DESC, m.release_date DESC';
          break;
        case 'release_date':
          orderClause = 'm.release_date DESC, m.rating DESC';
          break;
        case 'popularity':
          orderClause = 'm.view_count DESC, m.rating DESC';
          break;
        case 'created_at':
          orderClause = 'm.created_at DESC';
          break;
      }
    }

    const whereString = conditions.join(' AND ');

    // Total Count
    const countSql = `SELECT COUNT(*) as total FROM movies m WHERE ${whereString}`;
    const countRes = await Database.query(countSql, params);
    const total = parseInt(countRes.rows[0].total, 10);

    // Results Query
    params.push(limit);
    const limitIdx = pIdx++;
    params.push(offset);
    const offsetIdx = pIdx++;

    const selectSql = `
      SELECT m.*,
             COALESCE(
               (SELECT json_agg(g.name) 
                FROM movie_genres mg 
                JOIN genres g ON mg.genre_id = g.id 
                WHERE mg.movie_id = m.id), '[]'::json
             ) as genres,
             (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count
      FROM movies m
      WHERE ${whereString}
      ORDER BY ${orderClause}
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
    `;

    const res = await Database.query(selectSql, params);
    const items = res.rows.map((row) => MovieFormatUtil.formatMovieCard(row, userContext));
    const totalPages = Math.ceil(total / limit) || 1;

    return { items, total, page, totalPages };
  }

  /**
   * Instant search typeahead suggestions across titles, actors, directors, and genres.
   */
  static async getSearchSuggestions(query: string): Promise<SearchSuggestionsDTO> {
    if (!query || !query.trim()) {
      return { query: '', titles: [], actors: [], directors: [], genres: [] };
    }

    const cleanQ = query.trim();
    const likeArg = `%${cleanQ}%`;

    // 1. Matching Movie Titles
    const titlesRes = await Database.query(
      `SELECT id, title, poster_asset_id, release_date
       FROM movies
       WHERE status = 'LIVE' AND (title ILIKE $1 OR original_title ILIKE $1)
       ORDER BY 
         CASE WHEN LOWER(title) LIKE LOWER($2) || '%' THEN 1 ELSE 2 END,
         rating DESC
       LIMIT 5`,
      [likeArg, cleanQ]
    );

    const titles = titlesRes.rows.map((r) => ({
      id: r.id,
      title: r.title,
      posterUrl: r.poster_asset_id ? `/api/v1/storage/asset/${r.poster_asset_id}` : null,
      releaseYear: r.release_date ? new Date(r.release_date).getFullYear() : null,
    }));

    // 2. Matching Actors
    const actorsRes = await Database.query(
      `SELECT mc.name, COUNT(DISTINCT mc.movie_id) as movie_count
       FROM movie_cast mc
       JOIN movies m ON mc.movie_id = m.id
       WHERE m.status = 'LIVE' AND mc.name ILIKE $1
       GROUP BY mc.name
       ORDER BY movie_count DESC
       LIMIT 4`,
      [likeArg]
    );

    const actors = actorsRes.rows.map((r) => ({
      name: r.name,
      movieCount: parseInt(r.movie_count, 10),
    }));

    // 3. Matching Directors
    const dirRes = await Database.query(
      `SELECT m.director as name, COUNT(*) as movie_count
       FROM movies m
       WHERE m.status = 'LIVE' AND m.director IS NOT NULL AND m.director ILIKE $1
       GROUP BY m.director
       ORDER BY movie_count DESC
       LIMIT 3`,
      [likeArg]
    );

    const directors = dirRes.rows.map((r) => ({
      name: r.name,
      movieCount: parseInt(r.movie_count, 10),
    }));

    // 4. Matching Genres
    const genresRes = await Database.query(
      `SELECT id, name, slug FROM genres WHERE name ILIKE $1 LIMIT 3`,
      [likeArg]
    );

    const suggestions = [
      ...titles.map((t) => ({ text: t.title, type: 'movie', id: t.id })),
      ...actors.map((a) => ({ text: a.name, type: 'actor' })),
      ...directors.map((d) => ({ text: d.name, type: 'director' })),
      ...genresRes.rows.map((g) => ({ text: g.name, type: 'genre', slug: g.slug })),
    ];

    return {
      query: cleanQ,
      suggestions,
      titles,
      actors,
      directors,
      genres: genresRes.rows,
    };
  }

  /**
   * Multi-entity search grouping movies, people, and collections.
   */
  static async searchMultiEntity(filters: SearchFilters, userId?: string) {
    const movieResults = await this.searchMovies(filters, userId);

    let people: any[] = [];
    let collections: any[] = [];

    if (filters.query && filters.query.trim()) {
      const q = filters.query.trim();
      const peopleRes = await Database.query(
        `SELECT mc.name, mc.profile_path, COUNT(DISTINCT mc.movie_id) as movie_count
         FROM movie_cast mc
         JOIN movies m ON mc.movie_id = m.id
         WHERE m.status = 'LIVE' AND mc.name ILIKE $1
         GROUP BY mc.name, mc.profile_path
         ORDER BY movie_count DESC
         LIMIT 6`,
        [`%${q}%`]
      );
      people = peopleRes.rows.map((r) => ({
        name: r.name,
        profileUrl: r.profile_path ? `/api/v1/storage/asset/${r.profile_path}` : null,
        movieCount: parseInt(r.movie_count, 10),
      }));

      const colRes = await Database.query(
        `SELECT c.id, c.title, c.slug, c.description, COUNT(cm.movie_id) as movie_count
         FROM collections c
         LEFT JOIN collection_movies cm ON c.id = cm.collection_id
         WHERE c.title ILIKE $1
         GROUP BY c.id, c.title, c.slug, c.description
         ORDER BY c.title ASC
         LIMIT 4`,
        [`%${q}%`]
      );
      collections = colRes.rows.map((r) => ({
        id: r.id,
        title: r.title,
        slug: r.slug,
        description: r.description,
        movieCount: parseInt(r.movie_count, 10),
      }));
    }

    return {
      query: filters.query || '',
      movies: movieResults,
      people,
      collections,
    };
  }

  /**
   * Retrieves available search and discovery filters.
   */
  static async getAvailableFilters() {
    const genresRes = await Database.query(
      `SELECT g.id, g.name, g.slug, COUNT(mg.movie_id) as movie_count
       FROM genres g
       LEFT JOIN movie_genres mg ON g.id = mg.genre_id
       LEFT JOIN movies m ON mg.movie_id = m.id AND m.status = 'LIVE'
       GROUP BY g.id, g.name, g.slug
       ORDER BY movie_count DESC, g.name ASC`
    );

    const langRes = await Database.query(
      `SELECT DISTINCT original_language as code, COUNT(*) as count 
       FROM movies WHERE status = 'LIVE' AND original_language IS NOT NULL 
       GROUP BY original_language ORDER BY count DESC`
    );

    const yearRes = await Database.query(
      `SELECT MIN(EXTRACT(YEAR FROM release_date)) as min_year, 
              MAX(EXTRACT(YEAR FROM release_date)) as max_year 
       FROM movies WHERE status = 'LIVE'`
    );

    const categoriesRes = await Database.query(
      `SELECT id, name, slug, description FROM categories ORDER BY display_order ASC`
    );

    return {
      genres: genresRes.rows,
      categories: categoriesRes.rows,
      languages: langRes.rows.map((l) => ({ code: l.code, count: parseInt(l.count, 10) })),
      yearRange: {
        min: yearRes.rows[0]?.min_year ? parseInt(yearRes.rows[0].min_year, 10) : 1970,
        max: yearRes.rows[0]?.max_year ? parseInt(yearRes.rows[0].max_year, 10) : new Date().getFullYear(),
      },
      contentTypes: [
        { label: 'All Content', value: 'ALL' },
        { label: 'Free Movies', value: 'FREE' },
        { label: 'Premium Only', value: 'PREMIUM' },
      ],
      sortOptions: [
        { label: 'Relevance', value: 'relevance' },
        { label: 'Highest Rated', value: 'rating' },
        { label: 'Release Date', value: 'release_date' },
        { label: 'Most Popular', value: 'popularity' },
      ],
    };
  }
}
