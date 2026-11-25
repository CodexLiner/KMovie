export interface MovieCardDTO {
  id: string;
  title: string;
  originalTitle: string | null;
  overview: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  releaseDate: string | null;
  releaseYear: number | null;
  runtime: number | null;
  genres: string[];
  language: string;
  ageRating: string;
  director: string | null;
  rating: number;
  isPremium: boolean;
  isFeatured: boolean;
  contentType: 'MOVIE' | 'SERIES';
  totalSeasons?: number;
  totalEpisodes?: number;
  isInWatchlist: boolean;
  isContinueWatching: boolean;
  watchProgress: {
    positionSeconds: number;
    totalDurationSeconds: number;
    progressPercentage: number;
    episodeId?: string | null;
    episodeNumber?: number | null;
    seasonNumber?: number | null;
    episodeTitle?: string | null;
  } | null;
  playbackAvailable: boolean;
  recommendationReason?: string;
}

export class MovieFormatUtil {
  /**
   * Shared SQL predicate ensuring a title is actually playable:
   * - SERIES must have at least one LIVE episode with an uploaded video_file_id
   * - MOVIE must have at least one transcoded video rendition
   */
  static playableFilterSql(alias: string = 'm'): string {
    return `(
      (${alias}.content_type = 'SERIES' AND EXISTS (
        SELECT 1 FROM episodes e
        WHERE e.series_id = ${alias}.id AND e.status = 'LIVE' AND e.video_file_id IS NOT NULL
      ))
      OR
      (${alias}.content_type != 'SERIES' AND EXISTS (
        SELECT 1 FROM video_renditions vr
        JOIN video_files vf ON vr.video_file_id = vf.id
        WHERE vf.movie_id = ${alias}.id
      ))
    )`;
  }

  static formatMovieCard(row: any, userContext?: { watchlistIds?: Set<string>; continueWatchingMap?: Map<string, any> }): MovieCardDTO {
    const releaseDate = row.release_date ? new Date(row.release_date).toISOString().split('T')[0] : null;
    const releaseYear = releaseDate ? parseInt(releaseDate.split('-')[0], 10) : null;

    let genres: string[] = [];
    if (Array.isArray(row.genres)) {
      genres = row.genres.filter(Boolean);
    } else if (typeof row.genres === 'string') {
      try {
        const parsed = JSON.parse(row.genres);
        if (Array.isArray(parsed)) genres = parsed.map((g: any) => (typeof g === 'string' ? g : g.name));
      } catch {
        genres = row.genres.split(',').map((s: string) => s.trim()).filter(Boolean);
      }
    }

    // Resolve Poster & Backdrop URLs
    let posterUrl: string | null = null;
    if (row.poster_asset_id) {
      posterUrl = `/api/v1/storage/asset/${row.poster_asset_id}`;
    } else if (row.poster_storage_key) {
      posterUrl = `/api/v1/storage/asset/${row.poster_asset_id || row.id}`;
    }

    let backdropUrl: string | null = null;
    if (row.backdrop_asset_id) {
      backdropUrl = `/api/v1/storage/asset/${row.backdrop_asset_id}`;
    } else if (row.backdrop_storage_key) {
      backdropUrl = `/api/v1/storage/asset/${row.backdrop_asset_id || row.id}`;
    }

    // User-specific states
    const isInWatchlist = userContext?.watchlistIds ? userContext.watchlistIds.has(row.id) : (row.is_in_watchlist === true);
    let isContinueWatching = false;
    let watchProgress = null;

    if (userContext?.continueWatchingMap && userContext.continueWatchingMap.has(row.id)) {
      const cw = userContext.continueWatchingMap.get(row.id);
      const pos = cw.last_position_seconds || 0;
      const total = cw.total_duration_seconds || (row.runtime_minutes ? row.runtime_minutes * 60 : 0);
      const pct = total > 0 ? Math.min(100, Math.round((pos / total) * 100)) : 0;
      isContinueWatching = pos > 0 && pct < 95;
      watchProgress = {
        positionSeconds: pos,
        totalDurationSeconds: total,
        progressPercentage: pct,
        episodeId: cw.episode_id || null,
        episodeNumber: cw.episode_number != null ? Number(cw.episode_number) : null,
        seasonNumber: cw.season_number != null ? Number(cw.season_number) : null,
        episodeTitle: cw.episode_title || null,
      };
    } else if (row.last_position_seconds != null) {
      const pos = parseInt(row.last_position_seconds, 10) || 0;
      const total = parseInt(row.total_duration_seconds, 10) || (row.runtime_minutes ? row.runtime_minutes * 60 : 0);
      const pct = total > 0 ? Math.min(100, Math.round((pos / total) * 100)) : 0;
      isContinueWatching = pos > 0 && pct < 95;
      watchProgress = {
        positionSeconds: pos,
        totalDurationSeconds: total,
        progressPercentage: pct,
        episodeId: row.episode_id || null,
        episodeNumber: row.episode_number != null ? Number(row.episode_number) : null,
        seasonNumber: row.season_number != null ? Number(row.season_number) : null,
        episodeTitle: row.episode_title || null,
      };
    }

    const isSeries = row.content_type === 'SERIES';
    const playbackAvailable = isSeries
      ? (row.has_playable_episode != null ? row.has_playable_episode === true : true)
      : (row.rendition_count != null ? parseInt(row.rendition_count, 10) > 0 : true);

    return {
      id: row.id,
      title: row.title,
      originalTitle: row.original_title || row.title,
      overview: row.overview || null,
      posterUrl,
      backdropUrl,
      releaseDate,
      releaseYear,
      runtime: row.runtime_minutes != null ? parseInt(row.runtime_minutes, 10) : null,
      genres,
      language: row.original_language || 'en',
      ageRating: row.age_rating || 'UA',
      director: row.director || null,
      rating: row.rating != null ? parseFloat(Number(row.rating).toFixed(1)) : 7.5,
      isPremium: row.is_premium === true,
      isFeatured: row.is_featured === true,
      contentType: row.content_type === 'SERIES' ? 'SERIES' : 'MOVIE',
      ...(row.content_type === 'SERIES'
        ? {
            totalSeasons: row.total_seasons != null ? Number(row.total_seasons) : 1,
            totalEpisodes: row.total_episodes != null ? Number(row.total_episodes) : 1,
          }
        : {}),
      isInWatchlist,
      isContinueWatching,
      watchProgress,
      playbackAvailable,
      recommendationReason: row.recommendation_reason || undefined,
    };
  }
}
