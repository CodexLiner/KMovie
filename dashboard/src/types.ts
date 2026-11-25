export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'EDITOR' | 'UPLOADER';
}

export interface Subtitle {
  id: string;
  language_code: string;
  label: string;
  storage_key: string;
  is_default: boolean;
  created_at?: string;
}

export interface AudioTrack {
  id: string;
  language_code: string;
  label: string;
  audio_codec: string;
  channels: number;
  storage_key: string;
  is_default: boolean;
  created_at?: string;
}

export interface VideoFileInfo {
  id: string;
  original_filename: string;
  file_size_bytes: string | number;
  duration_seconds: number;
  width: number;
  height: number;
  video_codec: string;
  audio_codec: string;
  bitrate_kbps: number;
  frame_rate?: string;
  created_at: string;
}

export interface VideoVersion {
  id: string;
  original_filename: string;
  file_size_bytes: string | number;
  duration_seconds: number;
  width: number;
  height: number;
  created_at: string;
  rendition_count?: number | string;
}

export interface Episode {
  id: string;
  series_id: string;
  season_id: string;
  episode_number: number;
  title: string;
  overview?: string;
  runtime_minutes?: number;
  still_storage_key?: string;
  video_file_id?: string | null;
  air_date?: string;
  status: string;
}

export interface Season {
  id: string;
  series_id: string;
  season_number: number;
  title: string;
  overview?: string;
  episode_count: number;
  air_date?: string;
  episodes?: Episode[];
}

export interface Movie {
  id: string;
  external_id?: number | null;
  imdb_id?: string | null;
  content_type?: 'MOVIE' | 'SERIES';
  total_seasons?: number;
  total_episodes?: number;
  title: string;
  original_title?: string;
  overview?: string;
  release_date?: string;
  runtime_minutes?: number;
  original_language?: string;
  age_rating?: string;
  director?: string;
  is_featured: boolean;
  is_premium: boolean;
  status: 'DRAFT' | 'UPLOADING' | 'PROCESSING' | 'READY' | 'SCHEDULED' | 'LIVE' | 'UNPUBLISHED' | 'ARCHIVED' | 'FAILED';
  scheduled_at?: string;
  published_at?: string;
  created_at: string;
  updated_at: string;
  poster_storage_key?: string;
  backdrop_storage_key?: string;
  genres?: Array<{ id: number; name: string; slug: string }>;
  cast?: Array<{ id: string; name: string; character_name?: string; cast_order: number; profile_path?: string }>;
  renditions?: Array<{ id: string; resolution_label: string; width: number; height: number; bitrate_kbps: number; created_at?: string }>;
  subtitles?: Subtitle[];
  audioTracks?: AudioTrack[];
  videoFile?: VideoFileInfo | null;
  videoVersions?: VideoVersion[];
  latestProcessingJob?: ProcessingJob | null;
  seasons?: Season[];
}

export interface TMDBComparison {
  movieId: string;
  tmdbId: number;
  existing: {
    title: string;
    originalTitle?: string;
    overview?: string;
    releaseDate?: string | null;
    runtimeMinutes?: number;
    originalLanguage?: string;
    director?: string | null;
    imdbId?: string | null;
  };
  incoming: {
    title: string;
    originalTitle: string;
    overview: string;
    releaseDate: string | null;
    runtimeMinutes: number;
    originalLanguage: string;
    director: string | null;
    imdbId: string | null;
    posterUrl: string | null;
    backdropUrl: string | null;
    genres: string[];
    castCount: number;
  };
}

export interface TMDBMovieSummary {
  tmdbId: number;
  mediaType?: 'movie' | 'tv';
  title: string;
  originalTitle: string;
  overview: string;
  releaseDate: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  originalLanguage?: string;
  voteAverage?: number;
  alreadyImported?: boolean;
  totalSeasons?: number;
  totalEpisodes?: number;
}

export interface AnalyticsOverview {
  users: { total: number; active: number; premium: number };
  movies: { total: number; live: number; processing: number; scheduled: number; draft: number };
  playback: {
    activeStreamsNow: number;
    totalStreamsAllTime: number;
    uniqueViewers: number;
    totalWatchDurationMinutes: number;
    avgWatchDurationSeconds: number;
  };
  topMovies: Array<{ id: string; title: string; total_views: string; watched_minutes: string }>;
  topGenres: Array<{ name: string; movie_count: string }>;
  storage: { bytesUsed: number; formatted: string };
}

export interface ProcessingJob {
  id: string;
  movie_id: string;
  status: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  progress_percentage: number;
  current_stage: string;
  retry_count: number;
  logs?: string;
  error_message?: string;
  started_at?: string;
  finished_at?: string;
}

export interface AuditLog {
  id: string;
  admin_id: string;
  admin_email: string;
  admin_name: string;
  action: string;
  entity_type: string;
  entity_id: string;
  ip_address: string;
  payload_before?: any;
  payload_after?: any;
  created_at: string;
}

export interface Collection {
  id: string;
  title: string;
  slug: string;
  description?: string;
  is_featured: boolean;
  display_order?: number;
  backdrop_url?: string | null;
  poster_url?: string | null;
  movie_count?: string | number;
  movies?: Movie[];
  preview_movies?: {
    id: string;
    title: string;
    posterUrl: string | null;
    backdropUrl: string | null;
  }[];
}

