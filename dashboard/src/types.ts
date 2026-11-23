export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'EDITOR' | 'UPLOADER';
}

export interface Movie {
  id: string;
  external_id?: number | null;
  imdb_id?: string | null;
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
  genres?: Array<{ id: number; name: string; slug: string }>;
  cast?: Array<{ id: string; name: string; character_name?: string; cast_order: number }>;
  renditions?: Array<{ id: string; resolution_label: string; width: number; height: number; bitrate_kbps: number }>;
}

export interface TMDBMovieSummary {
  tmdbId: number;
  title: string;
  originalTitle: string;
  overview: string;
  releaseDate: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  alreadyImported?: boolean;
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
  movie_count?: string;
  movies?: Movie[];
}

