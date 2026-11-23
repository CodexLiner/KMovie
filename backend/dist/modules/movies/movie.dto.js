"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddAudioTrackSchema = exports.AddSubtitleSchema = exports.AddCastSchema = exports.BulkMovieActionSchema = exports.UpdateMovieSchema = exports.CreateMovieSchema = exports.CastMemberInputSchema = void 0;
const zod_1 = require("zod");
exports.CastMemberInputSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(150),
    characterName: zod_1.z.string().max(150).optional(),
    profilePath: zod_1.z.string().optional(),
    order: zod_1.z.number().int().default(0),
});
exports.CreateMovieSchema = zod_1.z.object({
    title: zod_1.z.string().min(1).max(300),
    originalTitle: zod_1.z.string().max(300).optional(),
    overview: zod_1.z.string().optional(),
    releaseDate: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    runtimeMinutes: zod_1.z.number().int().nonnegative().optional(),
    originalLanguage: zod_1.z.string().max(10).default('en'),
    ageRating: zod_1.z.string().max(10).default('PG-13'),
    director: zod_1.z.string().max(150).optional(),
    imdbId: zod_1.z.string().max(20).optional(),
    isFeatured: zod_1.z.boolean().default(false),
    isPremium: zod_1.z.boolean().default(false),
    genreIds: zod_1.z.array(zod_1.z.number().int()).optional(),
    cast: zod_1.z.array(exports.CastMemberInputSchema).optional(),
    posterUrl: zod_1.z.string().optional(),
    backdropUrl: zod_1.z.string().optional(),
});
exports.UpdateMovieSchema = exports.CreateMovieSchema.partial();
exports.BulkMovieActionSchema = zod_1.z.object({
    action: zod_1.z.enum(['PUBLISH', 'UNPUBLISH', 'ARCHIVE', 'DELETE']),
    movieIds: zod_1.z.array(zod_1.z.string().uuid()).min(1),
    reason: zod_1.z.string().optional(),
});
exports.AddCastSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(150),
    characterName: zod_1.z.string().max(150).optional(),
    profilePath: zod_1.z.string().url().optional(),
    order: zod_1.z.number().int().default(0),
});
exports.AddSubtitleSchema = zod_1.z.object({
    languageCode: zod_1.z.string().min(2).max(10),
    label: zod_1.z.string().min(1).max(100),
    storageKey: zod_1.z.string().optional(),
    content: zod_1.z.string().optional(),
    isDefault: zod_1.z.boolean().default(false),
});
exports.AddAudioTrackSchema = zod_1.z.object({
    languageCode: zod_1.z.string().min(2).max(10),
    label: zod_1.z.string().min(1).max(100),
    audioCodec: zod_1.z.string().default('aac'),
    channels: zod_1.z.number().int().default(2),
    storageKey: zod_1.z.string().min(1),
    isDefault: zod_1.z.boolean().default(false),
});
//# sourceMappingURL=movie.dto.js.map