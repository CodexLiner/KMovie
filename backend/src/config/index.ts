import dotenv from 'dotenv';
dotenv.config();

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '4000', 10),
  db: {
    connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/kmovie',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'default_jwt_secret_change_in_production_min_256_bits_1234567890',
    accessTtl: process.env.JWT_ACCESS_TTL || '15m',
    refreshTtlDays: 7,
  },
  crypto: {
    masterKey: process.env.MASTER_ENCRYPTION_KEY || '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  },
  tmdb: {
    apiKey: process.env.TMDB_API_KEY || '',
    accessToken: process.env.TMDB_ACCESS_TOKEN || '',
    baseUrl: process.env.TMDB_BASE_URL || 'https://api.tmdb.org/3',
    imageBaseUrl: process.env.TMDB_IMAGE_BASE_URL || 'https://image.tmdb.org/t/p',
  },
  storage: {
    driver: process.env.STORAGE_DRIVER || 'local',
    localRoot: process.env.STORAGE_LOCAL_ROOT || './storage_vault',
  },
  playback: {
    maxConcurrentStreams: parseInt(process.env.MAX_CONCURRENT_STREAMS || '2', 10),
    heartbeatTimeoutSeconds: parseInt(process.env.HEARTBEAT_TIMEOUT_SECONDS || '90', 10),
  },
  google: {
    clientIds: (process.env.GOOGLE_CLIENT_IDS || process.env.GOOGLE_CLIENT_ID || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  },
  transcoding: {
    maxConcurrentJobs: parseInt(process.env.TRANSCODING_MAX_CONCURRENT_JOBS || '2', 10),
    maxConcurrentRenditions: parseInt(process.env.TRANSCODING_MAX_CONCURRENT_RENDITIONS || '2', 10),
    preset: process.env.TRANSCODING_PRESET || 'veryfast',
    hardwareAcceleration: (process.env.TRANSCODING_HWACCEL || 'auto') as 'auto' | 'nvenc' | 'videotoolbox' | 'qsv' | 'amf' | 'vaapi' | 'none',
    segmentDurationSeconds: parseInt(process.env.TRANSCODING_SEGMENT_DURATION || '6', 10),
    progressiveAvailability: process.env.TRANSCODING_PROGRESSIVE !== 'false',
    scratchDir: process.env.TRANSCODING_SCRATCH_DIR || './storage_vault/tmp/transcode',
    forceReprocess: process.env.TRANSCODING_FORCE_REPROCESS === 'true',
  },
};

if (config.env === 'production') {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.includes('default_jwt_secret')) {
    throw new Error('FATAL: JWT_SECRET environment variable must be set to a secure string in production!');
  }
  if (!process.env.MASTER_ENCRYPTION_KEY || process.env.MASTER_ENCRYPTION_KEY.includes('0123456789abcdef')) {
    throw new Error('FATAL: MASTER_ENCRYPTION_KEY environment variable must be set to a secure 256-bit hex string in production!');
  }
}

