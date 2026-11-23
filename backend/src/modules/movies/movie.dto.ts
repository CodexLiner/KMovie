import { z } from 'zod';

export const CastMemberInputSchema = z.object({
  name: z.string().min(1).max(150),
  characterName: z.string().max(150).optional(),
  profilePath: z.string().optional(),
  order: z.number().int().default(0),
});

export const CreateMovieSchema = z.object({
  title: z.string().min(1).max(300),
  originalTitle: z.string().max(300).optional(),
  overview: z.string().optional(),
  releaseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  runtimeMinutes: z.number().int().nonnegative().optional(),
  originalLanguage: z.string().max(10).default('en'),
  ageRating: z.string().max(10).default('PG-13'),
  director: z.string().max(150).optional(),
  imdbId: z.string().max(20).optional(),
  isFeatured: z.boolean().default(false),
  isPremium: z.boolean().default(false),
  genreIds: z.array(z.number().int()).optional(),
  cast: z.array(CastMemberInputSchema).optional(),
  posterUrl: z.string().optional(),
  backdropUrl: z.string().optional(),
});

export const UpdateMovieSchema = CreateMovieSchema.partial();

export const BulkMovieActionSchema = z.object({
  action: z.enum(['PUBLISH', 'UNPUBLISH', 'ARCHIVE', 'DELETE']),
  movieIds: z.array(z.string().uuid()).min(1),
  reason: z.string().optional(),
});

export const AddCastSchema = z.object({
  name: z.string().min(1).max(150),
  characterName: z.string().max(150).optional(),
  profilePath: z.string().url().optional(),
  order: z.number().int().default(0),
});

export const AddSubtitleSchema = z.object({
  languageCode: z.string().min(2).max(10),
  label: z.string().min(1).max(100),
  storageKey: z.string().optional(),
  content: z.string().optional(),
  isDefault: z.boolean().default(false),
});

export const AddAudioTrackSchema = z.object({
  languageCode: z.string().min(2).max(10),
  label: z.string().min(1).max(100),
  audioCodec: z.string().default('aac'),
  channels: z.number().int().default(2),
  storageKey: z.string().min(1),
  isDefault: z.boolean().default(false),
});


