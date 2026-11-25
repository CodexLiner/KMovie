import { Database } from '../../database/pool';
import { NotFoundError, ForbiddenError } from '../../core/errors';
import { MovieFormatUtil, MovieCardDTO } from './movie-format.util';
import { RecommendationService } from '../recommendations/recommendation.service';
import { MovieStatus } from '../../core/enums';

export interface MovieFullDetailsResponse {
  movie: {
    id: string;
    title: string;
    originalTitle: string | null;
    overview: string | null;
    releaseDate: string | null;
    releaseYear: number | null;
    runtime: number | null;
    originalLanguage: string;
    ageRating: string;
    director: string | null;
    writers: string[];
    rating: number;
    viewCount: number;
    isFeatured: boolean;
    isPremium: boolean;
    contentType: 'MOVIE' | 'SERIES';
    totalSeasons: number;
    totalEpisodes: number;
    imdbId: string | null;
    tmdbId: number | null;
    genres: { id: number; name: string; slug: string }[];
    categories: { id: number; name: string; slug: string }[];
    contentLabels: string[];
  };
  images: {
    posterUrl: string | null;
    backdropUrl: string | null;
    logoUrl: string | null;
  };
  cast: {
    id: string;
    name: string;
    characterName: string | null;
    profileUrl: string | null;
    castOrder: number;
  }[];
  media: {
    playbackAvailable: boolean;
    streamingQualities: string[];
    audioLanguages: { code: string; label: string; codec: string; channels: number; isDefault: boolean }[];
    subtitleLanguages: { id: string; code: string; label: string; isDefault: boolean }[];
    trailers: { id: string; title: string; durationSeconds: number; thumbnailUrl: string | null; streamUrl: string | null; isDefault: boolean }[];
    requiresSubscription: boolean;
    canPlay: boolean;
  };
  userState: {
    isInWatchlist: boolean;
    isLiked: boolean;
    likeCount: number;
    isCurrentlyWatching: boolean;
    watchProgress: {
      positionSeconds: number;
      totalDurationSeconds: number;
      progressPercentage: number;
      episodeId?: string | null;
      episodeNumber?: number | null;
      seasonNumber?: number | null;
      episodeTitle?: string | null;
    } | null;
    isCompleted: boolean;
  };
  similar: MovieCardDTO[];
  seasons: {
    id: string;
    seasonNumber: number;
    title: string;
    overview: string | null;
    posterUrl: string | null;
    episodeCount: number;
    episodes: {
      id: string;
      episodeNumber: number;
      title: string;
      overview: string | null;
      runtimeMinutes: number | null;
      stillUrl: string | null;
      airDate: string | null;
      playbackAvailable: boolean;
    }[];
  }[];
  sections: {
    id: string;
    title: string;
    recommendationType: string;
    reason?: string;
    items: MovieCardDTO[];
    hasMore: boolean;
  }[];
}

export class MovieDetailsService {
  /**
   * Fetches complete Netflix-style movie details with media metadata, user state, and related sections.
   */
  static async getMovieDetails(
    movieId: string,
    userId?: string,
    isAdmin: boolean = false,
    options: { similarLimit?: number } = {}
  ): Promise<MovieFullDetailsResponse> {
    const movieWhere = isAdmin ? 'm.id = $1' : "m.id = $1 AND m.status = 'LIVE'";
    const movieRes = await Database.query(`SELECT m.* FROM movies m WHERE ${movieWhere}`, [movieId]);

    if (movieRes.rowCount === 0) {
      // Check if movie exists but is unpublished
      if (!isAdmin) {
        const existCheck = await Database.query(`SELECT id, status FROM movies WHERE id = $1`, [movieId]);
        if (existCheck.rowCount && existCheck.rows[0].status !== MovieStatus.LIVE) {
          throw new ForbiddenError('This title is currently not available for streaming');
        }
      }
      throw new NotFoundError('Movie not found');
    }

    const movie = movieRes.rows[0];

    // Increment view count asynchronously
    Database.query(`UPDATE movies SET view_count = view_count + 1 WHERE id = $1`, [movieId]).catch(() => {});

    // 1. Fetch Cast
    const castRes = await Database.query(
      `SELECT id, name, character_name, profile_path, cast_order 
       FROM movie_cast 
       WHERE movie_id = $1 
       ORDER BY cast_order ASC`,
      [movieId]
    );
    const cast = castRes.rows.map((c) => ({
      id: c.id,
      name: c.name,
      characterName: c.character_name,
      profileUrl: c.profile_path ? (c.profile_path.startsWith('http') ? c.profile_path : `/api/v1/storage/asset/${c.profile_path}`) : null,
      castOrder: c.cast_order,
    }));

    // 2. Fetch Genres & Categories
    const genresRes = await Database.query(
      `SELECT g.id, g.name, g.slug 
       FROM movie_genres mg 
       JOIN genres g ON mg.genre_id = g.id 
       WHERE mg.movie_id = $1`,
      [movieId]
    );

    const categoriesRes = await Database.query(
      `SELECT c.id, c.name, c.slug 
       FROM movie_categories mc 
       JOIN categories c ON mc.category_id = c.id 
       WHERE mc.movie_id = $1`,
      [movieId]
    );

    // 3. Fetch Audio Tracks & Subtitles
    const audioRes = await Database.query(
      `SELECT id, language_code, label, audio_codec, channels, is_default 
       FROM audio_tracks 
       WHERE movie_id = $1 
       ORDER BY is_default DESC, label ASC`,
      [movieId]
    );

    const subsRes = await Database.query(
      `SELECT id, language_code, label, is_default 
       FROM subtitles 
       WHERE movie_id = $1 
       ORDER BY is_default DESC, label ASC`,
      [movieId]
    );

    // 4. Fetch Available Streaming Qualities (Without leaking storage keys or encryption keys)
    const rendRes = await Database.query(
      `SELECT DISTINCT vr.resolution_label, vr.height
       FROM video_renditions vr
       JOIN video_files vf ON vr.video_file_id = vf.id
       WHERE vf.movie_id = $1 AND vr.status = 'COMPLETED'
       ORDER BY vr.height DESC`,
      [movieId]
    );
    const streamingQualities = rendRes.rows.map((r) => r.resolution_label);

    // 5. Fetch Trailers
    const trailersRes = await Database.query(
      `SELECT id, title, duration_seconds, thumbnail_key, is_default, storage_key 
       FROM trailers 
       WHERE movie_id = $1 
       ORDER BY is_default DESC`,
      [movieId]
    );
    const trailers = trailersRes.rows.map((t) => ({
      id: t.id,
      title: t.title,
      durationSeconds: t.duration_seconds,
      thumbnailUrl: t.thumbnail_key ? `/api/v1/storage/asset/${t.thumbnail_key}` : null,
      streamUrl: t.storage_key ? `/api/v1/storage/asset/${t.storage_key}` : null,
      isDefault: t.is_default,
    }));

    // 6. User State (Watchlist, Watch Progress, Entitlement)
    let isInWatchlist = false;
    let isLiked = false;
    let likeCount = 0;
    let isCurrentlyWatching = false;
    let isCompleted = false;
    let watchProgress = null;
    let userIsPremium = false;

    const likeCountRes = await Database.query(`SELECT COUNT(*)::int AS count FROM movie_likes WHERE movie_id = $1`, [movieId]);
    likeCount = likeCountRes.rows[0]?.count ?? 0;

    if (userId) {
      const uRes = await Database.query(`SELECT is_premium FROM users WHERE id = $1`, [userId]);
      if (uRes.rowCount) userIsPremium = uRes.rows[0].is_premium === true;

      const [wlRes, likeRes] = await Promise.all([
        Database.query(`SELECT 1 FROM watchlist WHERE user_id = $1 AND movie_id = $2`, [userId, movieId]),
        Database.query(`SELECT 1 FROM movie_likes WHERE user_id = $1 AND movie_id = $2`, [userId, movieId]),
      ]);
      isInWatchlist = wlRes.rowCount ? wlRes.rowCount > 0 : false;
      isLiked = likeRes.rowCount ? likeRes.rowCount > 0 : false;

      const whRes = await Database.query(
        `SELECT wh.last_position_seconds, wh.total_duration_seconds, wh.completed, wh.episode_id,
                e.episode_number, e.title as episode_title, s.season_number
         FROM watch_history wh
         LEFT JOIN episodes e ON wh.episode_id = e.id
         LEFT JOIN seasons s ON e.season_id = s.id
         WHERE wh.user_id = $1 AND wh.movie_id = $2`,
        [userId, movieId]
      );
      if (whRes.rowCount && whRes.rowCount > 0) {
        const wh = whRes.rows[0];
        const pos = wh.last_position_seconds || 0;
        const total = wh.total_duration_seconds || (movie.runtime_minutes ? movie.runtime_minutes * 60 : 0);
        const pct = total > 0 ? Math.min(100, Math.round((pos / total) * 100)) : 0;
        isCompleted = wh.completed === true || pct >= 95;
        isCurrentlyWatching = pos > 0 && !isCompleted;
        watchProgress = {
          positionSeconds: pos,
          totalDurationSeconds: total,
          progressPercentage: pct,
          episodeId: wh.episode_id || null,
          episodeNumber: wh.episode_number != null ? Number(wh.episode_number) : null,
          seasonNumber: wh.season_number != null ? Number(wh.season_number) : null,
          episodeTitle: wh.episode_title || null,
        };
      }
    }

    const requiresSubscription = movie.is_premium === true && !userIsPremium;
    const canPlay = (!movie.is_premium || userIsPremium) && streamingQualities.length > 0;

    // 6b. Fetch Seasons & Episodes if this is a Web Series
    let seasons: MovieFullDetailsResponse['seasons'] = [];
    if (movie.content_type === 'SERIES') {
      const epWhere = isAdmin
        ? 'e.season_id = s.id'
        : "e.season_id = s.id AND e.status = 'LIVE' AND e.video_file_id IS NOT NULL";
      const seasonsRes = await Database.query(
        `SELECT s.*,
                COALESCE((
                  SELECT json_agg(json_build_object(
                    'id', e.id,
                    'episodeNumber', e.episode_number,
                    'title', e.title,
                    'overview', e.overview,
                    'runtimeMinutes', e.runtime_minutes,
                    'stillUrl', e.still_storage_key,
                    'airDate', e.air_date,
                    'playbackAvailable', (e.video_file_id IS NOT NULL)
                  ) ORDER BY e.episode_number ASC)
                  FROM episodes e
                  WHERE ${epWhere}
                ), '[]'::json) as episodes
         FROM seasons s
         WHERE s.series_id = $1
         ORDER BY s.season_number ASC`,
        [movieId]
      );
      seasons = seasonsRes.rows
        .map((s) => {
          const eps = Array.isArray(s.episodes) ? s.episodes : [];
          return {
            id: s.id,
            seasonNumber: Number(s.season_number),
            title: s.title,
            overview: s.overview || null,
            posterUrl: s.poster_storage_key || null,
            episodeCount: isAdmin ? Number(s.episode_count || eps.length) : eps.length,
            episodes: eps,
          };
        })
        .filter((s) => isAdmin || s.episodes.length > 0);
    }

    // 7. Contextual Related Content Sections
    const userContext = await RecommendationService.getUserContext(userId);
    const sections: MovieFullDetailsResponse['sections'] = [];
    const usedMovieIds = new Set<string>([movieId]);

    // Section 1: More Like This (Multi-Factor Similarity)
    const simLimit = options.similarLimit && options.similarLimit > 0 ? options.similarLimit : 10;
    const similar = await RecommendationService.getSimilarMovies(movieId, userId, simLimit, 0);
    const similarItems = similar.items.filter((m) => !usedMovieIds.has(m.id));
    similarItems.forEach((m) => usedMovieIds.add(m.id));

    sections.push({
      id: 'more_like_this',
      title: 'More Like This',
      recommendationType: 'content_similarity',
      reason: 'Titles sharing similar genres, themes and creators',
      items: similarItems,
      hasMore: similar.total > simLimit,
    });

    // Section 2: More From This Director
    if (movie.director) {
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
         WHERE m.status = 'LIVE' AND m.director = $1 AND m.id != $2 AND ${MovieFormatUtil.playableFilterSql('m')}
         ORDER BY m.rating DESC
         LIMIT 10`,
        [movie.director, movieId]
      );
      const dirItems = dirMoviesRes.rows
        .filter((r) => !usedMovieIds.has(r.id))
        .map((r) => {
          usedMovieIds.add(r.id);
          return MovieFormatUtil.formatMovieCard(r, userContext);
        });

      if (dirItems.length > 0) {
        sections.push({
          id: 'more_from_director',
          title: `More from ${movie.director}`,
          recommendationType: 'director_filmography',
          reason: `Other films directed by ${movie.director}`,
          items: dirItems,
          hasMore: false,
        });
      }
    }

    // Section 3: More From Top Cast Member
    if (cast.length > 0) {
      const topActor = cast[0];
      const castMoviesRes = await Database.query(
        `SELECT m.*,
                COALESCE(
                  (SELECT json_agg(g.name) 
                   FROM movie_genres mg 
                   JOIN genres g ON mg.genre_id = g.id 
                   WHERE mg.movie_id = m.id), '[]'::json
                ) as genres,
                (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count
         FROM movies m
         JOIN movie_cast mc ON m.id = mc.movie_id
         WHERE m.status = 'LIVE' AND mc.name = $1 AND m.id != $2 AND ${MovieFormatUtil.playableFilterSql('m')}
         ORDER BY m.rating DESC
         LIMIT 10`,
        [topActor.name, movieId]
      );
      const castItems = castMoviesRes.rows
        .filter((r) => !usedMovieIds.has(r.id))
        .map((r) => {
          usedMovieIds.add(r.id);
          return MovieFormatUtil.formatMovieCard(r, userContext);
        });

      if (castItems.length > 0) {
        sections.push({
          id: 'more_from_cast',
          title: `More with ${topActor.name}`,
          recommendationType: 'actor_filmography',
          reason: `Featuring ${topActor.name}`,
          items: castItems,
          hasMore: false,
        });
      }
    }

    const releaseDate = movie.release_date ? new Date(movie.release_date).toISOString().split('T')[0] : null;
    const releaseYear = releaseDate ? parseInt(releaseDate.split('-')[0], 10) : null;

    const hasPlayableEpisode = seasons.some((s) => s.episodes.some((e) => e.playbackAvailable));
    const playbackAvailable = streamingQualities.length > 0 || (movie.content_type === 'SERIES' && hasPlayableEpisode);
    const effectiveCanPlay = (!movie.is_premium || userIsPremium) && playbackAvailable;

    return {
      movie: {
        id: movie.id,
        title: movie.title,
        originalTitle: movie.original_title || movie.title,
        overview: movie.overview,
        releaseDate,
        releaseYear,
        runtime: movie.runtime_minutes != null ? parseInt(movie.runtime_minutes, 10) : null,
        originalLanguage: movie.original_language || 'en',
        ageRating: movie.age_rating || 'UA',
        director: movie.director,
        writers: [],
        rating: movie.rating != null ? parseFloat(Number(movie.rating).toFixed(1)) : 7.5,
        viewCount: movie.view_count || 0,
        isFeatured: movie.is_featured === true,
        isPremium: movie.is_premium === true,
        contentType: movie.content_type === 'SERIES' ? 'SERIES' : 'MOVIE',
        totalSeasons: movie.content_type === 'SERIES'
          ? (isAdmin ? Number(movie.total_seasons || seasons.length || 1) : seasons.length)
          : 0,
        totalEpisodes: movie.content_type === 'SERIES'
          ? (isAdmin ? Number(movie.total_episodes || 0) : seasons.reduce((acc, s) => acc + s.episodes.length, 0))
          : 0,
        imdbId: movie.imdb_id,
        tmdbId: movie.external_id,
        genres: genresRes.rows,
        categories: categoriesRes.rows,
        contentLabels: [movie.age_rating || 'UA', movie.is_premium ? 'PREMIUM' : 'FREE'].filter(Boolean),
      },
      images: {
        posterUrl: movie.poster_asset_id ? `/api/v1/storage/asset/${movie.poster_asset_id}` : null,
        backdropUrl: movie.backdrop_asset_id ? `/api/v1/storage/asset/${movie.backdrop_asset_id}` : null,
        logoUrl: movie.logo_asset_id ? `/api/v1/storage/asset/${movie.logo_asset_id}` : null,
      },
      cast,
      media: {
        playbackAvailable,
        streamingQualities,
        audioLanguages: audioRes.rows.map((a) => ({
          code: a.language_code,
          label: a.label,
          codec: a.audio_codec,
          channels: a.channels,
          isDefault: a.is_default,
        })),
        subtitleLanguages: subsRes.rows.map((s) => ({
          id: s.id,
          code: s.language_code,
          label: s.label,
          isDefault: s.is_default,
        })),
        trailers,
        requiresSubscription,
        canPlay: effectiveCanPlay,
      },
      userState: {
        isInWatchlist,
        isLiked,
        likeCount,
        isCurrentlyWatching,
        watchProgress,
        isCompleted,
      },
      similar: similarItems,
      seasons,
      sections,
    };
  }

  /**
   * Fetches trailers for a movie.
   */
  static async getMovieTrailers(movieId: string) {
    const trailersRes = await Database.query(
      `SELECT t.id, t.title, t.duration_seconds, t.thumbnail_key, t.is_default, t.storage_key
       FROM trailers t
       JOIN movies m ON t.movie_id = m.id
       WHERE t.movie_id = $1 AND m.status = 'LIVE'
       ORDER BY t.is_default DESC`,
      [movieId]
    );

    return trailersRes.rows.map((t) => ({
      id: t.id,
      title: t.title,
      durationSeconds: t.duration_seconds,
      thumbnailUrl: t.thumbnail_key ? `/api/v1/storage/asset/${t.thumbnail_key}` : null,
      streamUrl: t.storage_key ? `/api/v1/storage/asset/${t.storage_key}` : null,
      isDefault: t.is_default,
    }));
  }
}
