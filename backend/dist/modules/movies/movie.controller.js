"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.movieRouter = void 0;
const express_1 = require("express");
const movie_service_1 = require("./movie.service");
const movie_details_service_1 = require("./movie-details.service");
const recommendation_service_1 = require("../recommendations/recommendation.service");
const people_service_1 = require("../people/people.service");
const response_1 = require("../../core/response");
const validation_middleware_1 = require("../../middleware/validation.middleware");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const movie_dto_1 = require("./movie.dto");
const enums_1 = require("../../core/enums");
exports.movieRouter = (0, express_1.Router)();
// --- Public / Consumer Catalog Routes ---
exports.movieRouter.get('/public/catalog', async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 20;
        const result = await movie_service_1.MovieService.listMovies({
            page,
            limit,
            genreSlug: req.query.genre,
            language: req.query.language,
            year: req.query.year ? parseInt(req.query.year, 10) : undefined,
            isFeatured: req.query.featured === 'true' ? true : undefined,
            isPremium: req.query.premium === 'true' ? true : undefined,
            search: req.query.search,
            sortBy: req.query.sortBy,
            sortOrder: req.query.sortOrder,
        }, true // Published only
        );
        return response_1.ResponseUtil.success(res, result.movies, 200, result.meta);
    }
    catch (err) {
        next(err);
    }
});
exports.movieRouter.get('/public/:id', async (req, res, next) => {
    try {
        const movie = await movie_service_1.MovieService.getMovieById(req.params.id, true);
        return response_1.ResponseUtil.success(res, movie, 200);
    }
    catch (err) {
        next(err);
    }
});
// --- Netflix-Style Mobile Movie Details & Related Content Endpoints ---
// GET /api/v1/movies/:id/similar
exports.movieRouter.get('/:id/similar', auth_middleware_1.optionalAuthenticate, async (req, res, next) => {
    try {
        const limit = parseInt(req.query.limit, 10) || 12;
        const offset = parseInt(req.query.offset, 10) || 0;
        const userId = req.user?.sub;
        const data = await recommendation_service_1.RecommendationService.getSimilarMovies(req.params.id, userId, limit, offset);
        return response_1.ResponseUtil.success(res, data.items, 200, {
            total: data.total,
            limit,
            offset,
        });
    }
    catch (err) {
        next(err);
    }
});
// GET /api/v1/movies/:id/trailers
exports.movieRouter.get('/:id/trailers', async (req, res, next) => {
    try {
        const trailers = await movie_details_service_1.MovieDetailsService.getMovieTrailers(req.params.id);
        return response_1.ResponseUtil.success(res, trailers, 200);
    }
    catch (err) {
        next(err);
    }
});
// GET /api/v1/movies/:movieId/cast/:personId/movies
exports.movieRouter.get('/:movieId/cast/:personId/movies', auth_middleware_1.optionalAuthenticate, async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 20;
        const userId = req.user?.sub;
        const data = await people_service_1.PeopleService.getPersonMovies(req.params.personId, page, limit, userId);
        return response_1.ResponseUtil.success(res, data, 200, {
            page,
            limit,
            total: data.movieCount,
            totalPages: Math.ceil(data.movieCount / limit) || 1,
        });
    }
    catch (err) {
        next(err);
    }
});
// GET /api/v1/movies/:id (Netflix-style complete composite details)
exports.movieRouter.get('/:id', auth_middleware_1.optionalAuthenticate, async (req, res, next) => {
    try {
        // Avoid capturing admin or other sub-routes
        if (['admin', 'public', 'genres'].includes(req.params.id))
            return next();
        const userId = req.user?.sub;
        const isAdmin = req.user?.type === 'ADMIN';
        const details = await movie_details_service_1.MovieDetailsService.getMovieDetails(req.params.id, userId, isAdmin);
        return response_1.ResponseUtil.success(res, details, 200);
    }
    catch (err) {
        next(err);
    }
});
// --- Admin Movie Management Routes ---
exports.movieRouter.post('/admin', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN, enums_1.AdminRole.EDITOR]), (0, validation_middleware_1.validate)(movie_dto_1.CreateMovieSchema), async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const movie = await movie_service_1.MovieService.createMovie(req.user.sub, req.body, ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, movie, 201);
    }
    catch (err) {
        next(err);
    }
});
exports.movieRouter.get('/admin/list', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN, enums_1.AdminRole.EDITOR, enums_1.AdminRole.UPLOADER]), async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 20;
        const result = await movie_service_1.MovieService.listMovies({
            page,
            limit,
            status: req.query.status,
            search: req.query.search,
            sortBy: req.query.sortBy,
            sortOrder: req.query.sortOrder,
        }, false // Include all statuses
        );
        return response_1.ResponseUtil.success(res, result.movies, 200, result.meta);
    }
    catch (err) {
        next(err);
    }
});
exports.movieRouter.get('/admin/:id', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN, enums_1.AdminRole.EDITOR, enums_1.AdminRole.UPLOADER]), async (req, res, next) => {
    try {
        const movie = await movie_service_1.MovieService.getMovieById(req.params.id, false);
        return response_1.ResponseUtil.success(res, movie, 200);
    }
    catch (err) {
        next(err);
    }
});
exports.movieRouter.put('/admin/:id', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN, enums_1.AdminRole.EDITOR]), (0, validation_middleware_1.validate)(movie_dto_1.UpdateMovieSchema), async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const movie = await movie_service_1.MovieService.updateMovie(req.user.sub, req.params.id, req.body, ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, movie, 200);
    }
    catch (err) {
        next(err);
    }
});
exports.movieRouter.delete('/admin/:id', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN]), async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await movie_service_1.MovieService.deleteMovie(req.user.sub, req.params.id, ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// Add Subtitle
exports.movieRouter.post('/admin/:id/subtitles', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN, enums_1.AdminRole.EDITOR]), (0, validation_middleware_1.validate)(movie_dto_1.AddSubtitleSchema), async (req, res, next) => {
    try {
        const sub = await movie_service_1.MovieService.addSubtitle(req.params.id, req.body);
        return response_1.ResponseUtil.success(res, sub, 201);
    }
    catch (err) {
        next(err);
    }
});
// Delete Subtitle
exports.movieRouter.delete('/admin/:id/subtitles/:subtitleId', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN, enums_1.AdminRole.EDITOR]), async (req, res, next) => {
    try {
        const result = await movie_service_1.MovieService.deleteSubtitle(req.params.id, req.params.subtitleId);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// Set Default Subtitle
exports.movieRouter.patch('/admin/:id/subtitles/:subtitleId/default', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN, enums_1.AdminRole.EDITOR]), async (req, res, next) => {
    try {
        const result = await movie_service_1.MovieService.setDefaultSubtitle(req.params.id, req.params.subtitleId);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// Add Audio Track
exports.movieRouter.post('/admin/:id/audio', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN, enums_1.AdminRole.EDITOR]), (0, validation_middleware_1.validate)(movie_dto_1.AddAudioTrackSchema), async (req, res, next) => {
    try {
        const audio = await movie_service_1.MovieService.addAudioTrack(req.params.id, req.body);
        return response_1.ResponseUtil.success(res, audio, 201);
    }
    catch (err) {
        next(err);
    }
});
// Delete Audio Track
exports.movieRouter.delete('/admin/:id/audio/:audioTrackId', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN, enums_1.AdminRole.EDITOR]), async (req, res, next) => {
    try {
        const result = await movie_service_1.MovieService.deleteAudioTrack(req.params.id, req.params.audioTrackId);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// Set Default Audio Track
exports.movieRouter.patch('/admin/:id/audio/:audioTrackId/default', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN, enums_1.AdminRole.EDITOR]), async (req, res, next) => {
    try {
        const result = await movie_service_1.MovieService.setDefaultAudioTrack(req.params.id, req.params.audioTrackId);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// Duplicate Movie Metadata
exports.movieRouter.post('/admin/:id/duplicate', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN, enums_1.AdminRole.EDITOR]), async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await movie_service_1.MovieService.duplicateMovie(req.user.sub, req.params.id, ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, result, 201);
    }
    catch (err) {
        next(err);
    }
});
// Bulk Movie Actions
exports.movieRouter.post('/admin/bulk', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN]), (0, validation_middleware_1.validate)(movie_dto_1.BulkMovieActionSchema), async (req, res, next) => {
    try {
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await movie_service_1.MovieService.bulkAction(req.user.sub, req.body.action, req.body.movieIds, req.body.reason, ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, result, 200);
    }
    catch (err) {
        next(err);
    }
});
// Get All Genres (Dynamic Catalog)
exports.movieRouter.get('/genres', async (req, res, next) => {
    try {
        const genres = await movie_service_1.MovieService.getGenres();
        return response_1.ResponseUtil.success(res, genres, 200);
    }
    catch (err) {
        next(err);
    }
});
// Upload Movie Poster or Backdrop directly
exports.movieRouter.post('/admin/:id/images', auth_middleware_1.authenticate, (0, auth_middleware_1.requireAdmin)([enums_1.AdminRole.SUPER_ADMIN, enums_1.AdminRole.ADMIN, enums_1.AdminRole.EDITOR]), async (req, res, next) => {
    try {
        const { type, imageBase64 } = req.body;
        if (!type || !['poster', 'backdrop'].includes(type)) {
            return response_1.ResponseUtil.error(res, 400, 'VALIDATION_FAILED', 'type must be poster or backdrop');
        }
        if (!imageBase64) {
            return response_1.ResponseUtil.error(res, 400, 'VALIDATION_FAILED', 'imageBase64 is required');
        }
        const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
        const result = await movie_service_1.MovieService.uploadMovieImage(req.user.sub, req.params.id, type, imageBase64, ip, req.headers['user-agent']);
        return response_1.ResponseUtil.success(res, result, 201);
    }
    catch (err) {
        next(err);
    }
});
//# sourceMappingURL=movie.controller.js.map