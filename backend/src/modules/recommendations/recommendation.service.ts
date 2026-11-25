import { Database } from '../../database/pool';
import { MovieFormatUtil, MovieCardDTO } from '../movies/movie-format.util';
import { MovieStatus } from '../../core/enums';

export interface RecommendationSection {
  id: string;
  title: string;
  recommendationType: string;
  reason?: string;
  items: MovieCardDTO[];
  hasMore: boolean;
  totalItems?: number;
}

export class RecommendationService {
  /**
   * Builds the core SQL query fragment for fetching published movies with their genres,
   * assets, and rendition count.
   */
  private static getBaseMovieQuery(whereClause: string = 'm.status = $1', orderBy: string = 'm.created_at DESC'): string {
    return `
      SELECT m.*,
             COALESCE(
               (SELECT json_agg(g.name) 
                FROM movie_genres mg 
                JOIN genres g ON mg.genre_id = g.id 
                WHERE mg.movie_id = m.id), '[]'::json
             ) as genres,
             (SELECT COUNT(*) 
              FROM video_renditions vr 
              JOIN video_files vf ON vr.video_file_id = vf.id 
              WHERE vf.movie_id = m.id) as rendition_count
      FROM movies m
      WHERE ${whereClause}
      ORDER BY ${orderBy}
    `;
  }

  /**
   * Retrieves user context (watchlist IDs & continue watching progress map)
   */
  static async getUserContext(userId?: string): Promise<{ watchlistIds: Set<string>; continueWatchingMap: Map<string, any> }> {
    const watchlistIds = new Set<string>();
    const continueWatchingMap = new Map<string, any>();

    if (!userId) {
      return { watchlistIds, continueWatchingMap };
    }

    try {
      const wlRes = await Database.query(`SELECT movie_id FROM watchlist WHERE user_id = $1`, [userId]);
      for (const row of wlRes.rows) {
        watchlistIds.add(row.movie_id);
      }

      const cwRes = await Database.query(
        `SELECT wh.movie_id, wh.last_position_seconds, wh.total_duration_seconds, wh.completed, wh.episode_id,
                e.episode_number, e.title as episode_title, s.season_number
         FROM watch_history wh
         LEFT JOIN episodes e ON wh.episode_id = e.id
         LEFT JOIN seasons s ON e.season_id = s.id
         WHERE wh.user_id = $1`,
        [userId]
      );
      for (const row of cwRes.rows) {
        continueWatchingMap.set(row.movie_id, row);
      }
    } catch {
      // Graceful fallback if user queries fail
    }

    return { watchlistIds, continueWatchingMap };
  }

  /**
   * Multi-factor similarity algorithm for "More Like This".
   * Factors: shared genres (35%), director overlap (25%), cast overlap (20%),
   * release period proximity (10%), rating/popularity (10%).
   */
  static async getSimilarMovies(
    movieId: string,
    userId?: string,
    limit: number = 12,
    offset: number = 0
  ): Promise<{ items: MovieCardDTO[]; total: number }> {
    // 1. Fetch source movie details
    const sourceRes = await Database.query(
      `SELECT m.*, 
              (SELECT array_agg(genre_id) FROM movie_genres WHERE movie_id = m.id) as genre_ids,
              (SELECT array_agg(name) FROM movie_cast WHERE movie_id = m.id) as cast_names
       FROM movies m 
       WHERE m.id = $1`,
      [movieId]
    );

    if (sourceRes.rowCount === 0) {
      return { items: [], total: 0 };
    }

    const source = sourceRes.rows[0];
    const sourceGenreIds: number[] = source.genre_ids || [];
    const sourceDirector: string = source.director || '';
    const sourceCastNames: string[] = (source.cast_names || []).slice(0, 5); // top 5 actors
    const sourceYear = source.release_date ? new Date(source.release_date).getFullYear() : 2024;

    const userContext = await this.getUserContext(userId);

    // 2. Fetch candidate published movies
    const candidatesRes = await Database.query(
      `SELECT m.*,
              COALESCE(
                (SELECT json_agg(g.name) 
                 FROM movie_genres mg 
                 JOIN genres g ON mg.genre_id = g.id 
                 WHERE mg.movie_id = m.id), '[]'::json
              ) as genres,
              (SELECT array_agg(genre_id) FROM movie_genres WHERE movie_id = m.id) as genre_ids,
              (SELECT array_agg(name) FROM movie_cast WHERE movie_id = m.id) as cast_names,
              (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count
       FROM movies m
       WHERE m.status = 'LIVE' AND m.id != $1 AND ${MovieFormatUtil.playableFilterSql('m')}
       LIMIT 100`,
      [movieId]
    );

    // 3. Score and rank candidates
    const scored = candidatesRes.rows.map((cand) => {
      let score = 0;
      let primaryReason = 'Recommended for you';

      // Genre similarity (up to 40 pts)
      const candGenreIds: number[] = cand.genre_ids || [];
      const sharedGenres = sourceGenreIds.filter((id) => candGenreIds.includes(id));
      if (sharedGenres.length > 0) {
        score += sharedGenres.length * 20;
        primaryReason = 'Similar storyline and genre';
      }

      // Director match (30 pts)
      if (sourceDirector && cand.director && cand.director.toLowerCase() === sourceDirector.toLowerCase()) {
        score += 30;
        primaryReason = `Also directed by ${sourceDirector}`;
      }

      // Cast overlap (up to 25 pts)
      const candCastNames: string[] = cand.cast_names || [];
      const sharedCast = sourceCastNames.filter((actor) =>
        candCastNames.some((c) => c.toLowerCase() === actor.toLowerCase())
      );
      if (sharedCast.length > 0) {
        score += sharedCast.length * 15;
        if (score < 50) {
          primaryReason = `Features ${sharedCast[0]}`;
        }
      }

      // Release year proximity (up to 10 pts)
      if (cand.release_date) {
        const candYear = new Date(cand.release_date).getFullYear();
        const diff = Math.abs(candYear - sourceYear);
        if (diff <= 2) score += 10;
        else if (diff <= 5) score += 5;
      }

      // Rating bonus (up to 10 pts)
      const rating = cand.rating ? parseFloat(cand.rating) : 7.0;
      score += Math.round(rating);

      return {
        ...cand,
        matchScore: score,
        recommendation_reason: primaryReason,
      };
    });

    // Sort descending by match score
    scored.sort((a, b) => b.matchScore - a.matchScore);

    const total = scored.length;
    const paginated = scored.slice(offset, offset + limit);
    const items = paginated.map((row) => MovieFormatUtil.formatMovieCard(row, userContext));

    return { items, total };
  }

  /**
   * Retrieves discovery feeds (trending, popular, top_rated, latest, most_watched, hidden_gems)
   */
  static async getDiscoveryFeed(
    feedType: 'trending' | 'popular' | 'top-rated' | 'latest' | 'most-watched' | 'hidden-gems',
    timeWindow: 'day' | 'week' | 'month' = 'week',
    page: number = 1,
    limit: number = 20,
    userId?: string
  ): Promise<{ items: MovieCardDTO[]; total: number; page: number; totalPages: number }> {
    const offset = (page - 1) * limit;
    const userContext = await this.getUserContext(userId);

    let orderBy = 'm.created_at DESC';
    let extraWhere = '';

    switch (feedType) {
      case 'trending':
        // Trending: combination of view count and recent release/publish
        orderBy = 'm.view_count DESC, m.published_at DESC';
        break;
      case 'popular':
        orderBy = 'm.view_count DESC, m.rating DESC';
        break;
      case 'top-rated':
        orderBy = 'm.rating DESC, m.release_date DESC';
        break;
      case 'latest':
        orderBy = 'm.release_date DESC, m.published_at DESC';
        break;
      case 'most-watched':
        orderBy = 'm.view_count DESC';
        break;
      case 'hidden-gems':
        extraWhere = 'AND m.rating >= 7.5';
        orderBy = 'm.rating DESC, m.view_count ASC';
        break;
    }

    const countRes = await Database.query(
      `SELECT COUNT(*) as total FROM movies m WHERE m.status = 'LIVE' AND ${MovieFormatUtil.playableFilterSql('m')} ${extraWhere}`
    );
    const total = parseInt(countRes.rows[0].total, 10);

    const moviesRes = await Database.query(
      `SELECT m.*,
              COALESCE(
                (SELECT json_agg(g.name) 
                 FROM movie_genres mg 
                 JOIN genres g ON mg.genre_id = g.id 
                 WHERE mg.movie_id = m.id), '[]'::json
              ) as genres,
              (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count
       FROM movies m
       WHERE m.status = 'LIVE' AND ${MovieFormatUtil.playableFilterSql('m')} ${extraWhere}
       ORDER BY ${orderBy}
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const items = moviesRes.rows.map((row) => MovieFormatUtil.formatMovieCard(row, userContext));
    const totalPages = Math.ceil(total / limit) || 1;

    return { items, total, page, totalPages };
  }

  /**
   * Multi-section personalized recommendations engine.
   * Tailored for returning users, with intelligent fallback for anonymous / new users.
   */
  static async getPersonalizedSections(userId?: string): Promise<RecommendationSection[]> {
    const sections: RecommendationSection[] = [];
    const usedMovieIds = new Set<string>();
    const userContext = await this.getUserContext(userId);

    // 1. Check user watch history for personalization
    let recentWatchedMovie: any = null;
    let favoriteGenre: any = null;
    let favoriteDirector: string | null = null;

    if (userId) {
      const recentRes = await Database.query(
        `SELECT m.id, m.title, m.director,
                (SELECT mg.genre_id FROM movie_genres mg WHERE mg.movie_id = m.id LIMIT 1) as genre_id
         FROM watch_history wh
         JOIN movies m ON wh.movie_id = m.id
         WHERE wh.user_id = $1 AND m.status = 'LIVE'
         ORDER BY wh.updated_at DESC
         LIMIT 1`,
        [userId]
      );
      if (recentRes.rowCount && recentRes.rowCount > 0) {
        recentWatchedMovie = recentRes.rows[0];
        if (recentWatchedMovie.director) favoriteDirector = recentWatchedMovie.director;
      }

      const favGenreRes = await Database.query(
        `SELECT g.id, g.name, COUNT(*) as cnt
         FROM watch_history wh
         JOIN movie_genres mg ON wh.movie_id = mg.movie_id
         JOIN genres g ON mg.genre_id = g.id
         WHERE wh.user_id = $1
         GROUP BY g.id, g.name
         ORDER BY cnt DESC
         LIMIT 1`,
        [userId]
      );
      if (favGenreRes.rowCount && favGenreRes.rowCount > 0) {
        favoriteGenre = favGenreRes.rows[0];
      }
    }

    // Section 1: "Because You Watched {Title}" or "Recommended For You"
    if (recentWatchedMovie) {
      const similar = await this.getSimilarMovies(recentWatchedMovie.id, userId, 10, 0);
      const filtered = similar.items.filter((m) => !usedMovieIds.has(m.id));
      filtered.forEach((m) => usedMovieIds.add(m.id));

      if (filtered.length > 0) {
        sections.push({
          id: `because_you_watched_${recentWatchedMovie.id}`,
          title: `Because You Watched ${recentWatchedMovie.title}`,
          recommendationType: 'history_based',
          reason: `Fans of ${recentWatchedMovie.title} also enjoy these titles`,
          items: filtered,
          hasMore: filtered.length >= 10,
        });
      }
    }

    // Section 2: "Based On Your Favorite Genres"
    if (favoriteGenre) {
      const genreMoviesRes = await Database.query(
        `SELECT m.*,
                COALESCE(
                  (SELECT json_agg(g.name) 
                   FROM movie_genres mg 
                   JOIN genres g ON mg.genre_id = g.id 
                   WHERE mg.movie_id = m.id), '[]'::json
                ) as genres,
                (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count
         FROM movies m
         JOIN movie_genres mg ON m.id = mg.movie_id
         WHERE m.status = 'LIVE' AND mg.genre_id = $1 AND ${MovieFormatUtil.playableFilterSql('m')}
         ORDER BY m.rating DESC, m.view_count DESC
         LIMIT 15`,
        [favoriteGenre.id]
      );
      const items = genreMoviesRes.rows
        .filter((r) => !usedMovieIds.has(r.id))
        .map((r) => {
          usedMovieIds.add(r.id);
          return MovieFormatUtil.formatMovieCard(r, userContext);
        });

      if (items.length > 0) {
        sections.push({
          id: `favorite_genre_${favoriteGenre.id}`,
          title: `Top in ${favoriteGenre.name}`,
          recommendationType: 'genre_based',
          reason: `Because you frequently stream ${favoriteGenre.name}`,
          items: items.slice(0, 10),
          hasMore: items.length > 10,
        });
      }
    }

    // Section 3: "More From Your Favorite Directors"
    if (favoriteDirector) {
      const dirMoviesRes = await Database.query(
        `SELECT m.*,
                COALESCE(
                  (SELECT json_agg(g.name) 
                   FROM movie_genres mg 
                   JOIN genres g ON mg.genre_id = g.id 
                   WHERE mg.movie_id = m.id), '[]'::json
                ) as genres,
                (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count
         FROM movies m
         WHERE m.status = 'LIVE' AND m.director = $1 AND ${MovieFormatUtil.playableFilterSql('m')}
         ORDER BY m.rating DESC
         LIMIT 10`,
        [favoriteDirector]
      );
      const items = dirMoviesRes.rows
        .filter((r) => !usedMovieIds.has(r.id))
        .map((r) => {
          usedMovieIds.add(r.id);
          return MovieFormatUtil.formatMovieCard(r, userContext);
        });

      if (items.length > 0) {
        sections.push({
          id: `director_${encodeURIComponent(favoriteDirector)}`,
          title: `Directed by ${favoriteDirector}`,
          recommendationType: 'director_based',
          reason: `Masterpieces crafted by ${favoriteDirector}`,
          items,
          hasMore: false,
        });
      }
    }

    // Section 4: General "Recommended For You" (Hybrid top rated & popular)
    const hybridRes = await Database.query(
      `SELECT m.*,
              COALESCE(
                (SELECT json_agg(g.name) 
                 FROM movie_genres mg 
                 JOIN genres g ON mg.genre_id = g.id 
                 WHERE mg.movie_id = m.id), '[]'::json
              ) as genres,
              (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count
       FROM movies m
       WHERE m.status = 'LIVE' AND ${MovieFormatUtil.playableFilterSql('m')}
       ORDER BY m.rating DESC, m.view_count DESC
       LIMIT 20`
    );
    const hybridItems = hybridRes.rows
      .filter((r) => !usedMovieIds.has(r.id))
      .map((r) => {
        usedMovieIds.add(r.id);
        return MovieFormatUtil.formatMovieCard(r, userContext);
      });

    sections.push({
      id: 'recommended_for_you',
      title: 'Recommended For You',
      recommendationType: 'hybrid_curated',
      reason: 'Top rated selections tailored for your taste',
      items: hybridItems.slice(0, 10),
      hasMore: hybridItems.length > 10,
    });

    // Section 5: "Trending Now"
    const trendingFeed = await this.getDiscoveryFeed('trending', 'week', 1, 10, userId);
    const trendingItems = trendingFeed.items.filter((m) => !usedMovieIds.has(m.id));
    if (trendingItems.length > 0) {
      sections.push({
        id: 'trending_now',
        title: 'Trending Now',
        recommendationType: 'platform_trending',
        reason: 'Most watched titles across the platform this week',
        items: trendingItems,
        hasMore: trendingFeed.total > 10,
      });
    }

    return sections;
  }
}
