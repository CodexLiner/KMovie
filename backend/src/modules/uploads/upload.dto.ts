import { z } from 'zod';

export const InitiateUploadSchema = z.object({
  movieId: z.string().uuid(),
  episodeId: z.string().uuid().optional(),
  fileName: z.string().min(3),
  fileSizeBytes: z.number().int().positive(),
  mimeType: z.string().default('video/mp4'),
  totalParts: z.number().int().positive().default(1),
});

export const CompleteUploadSchema = z.object({
  expectedSha256: z.string().length(64).optional(),
});

