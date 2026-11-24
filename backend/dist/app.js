"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const auth_controller_1 = require("./modules/auth/auth.controller");
const tmdb_controller_1 = require("./modules/tmdb/tmdb.controller");
const movie_controller_1 = require("./modules/movies/movie.controller");
const collection_controller_1 = require("./modules/collections/collection.controller");
const upload_controller_1 = require("./modules/uploads/upload.controller");
const processing_controller_1 = require("./modules/processing/processing.controller");
const publishing_controller_1 = require("./modules/publishing/publishing.controller");
const playback_controller_1 = require("./modules/playback/playback.controller");
const user_controller_1 = require("./modules/user/user.controller");
const user_mobile_controller_1 = require("./modules/user/user-mobile.controller");
const home_controller_1 = require("./modules/home/home.controller");
const search_controller_1 = require("./modules/search/search.controller");
const discover_controller_1 = require("./modules/search/discover.controller");
const people_controller_1 = require("./modules/people/people.controller");
const genres_controller_1 = require("./modules/genres/genres.controller");
const categories_controller_1 = require("./modules/genres/categories.controller");
const recommendation_controller_1 = require("./modules/recommendations/recommendation.controller");
const app_config_controller_1 = require("./modules/system/app-config.controller");
const analytics_controller_1 = require("./modules/analytics/analytics.controller");
const storage_controller_1 = require("./modules/storage/storage.controller");
const system_controller_1 = require("./modules/system/system.controller");
const error_middleware_1 = require("./middleware/error.middleware");
const response_1 = require("./core/response");
function createApp() {
    const app = (0, express_1.default)();
    // Global Middlewares
    app.use((0, helmet_1.default)({
        crossOriginResourcePolicy: { policy: 'cross-origin' },
        contentSecurityPolicy: false,
    }));
    app.use((0, cors_1.default)({ origin: true, credentials: true }));
    app.use(express_1.default.raw({ type: 'application/octet-stream', limit: '100mb' }));
    app.use(express_1.default.json({ limit: '10mb' }));
    app.use(express_1.default.urlencoded({ extended: true }));
    // Root Health Check
    app.get('/health', (req, res) => {
        return response_1.ResponseUtil.success(res, {
            status: 'UP',
            service: 'kmovie-backend',
            timestamp: new Date().toISOString(),
        });
    });
    // Mount Feature Routers under /api/v1
    const apiV1 = express_1.default.Router();
    apiV1.use('/auth', auth_controller_1.authRouter);
    apiV1.use('/admin/tmdb', tmdb_controller_1.tmdbRouter);
    apiV1.use('/movies', movie_controller_1.movieRouter);
    apiV1.use('/collections', collection_controller_1.collectionRouter);
    apiV1.use('/admin/uploads', upload_controller_1.uploadRouter);
    apiV1.use('/admin/processing', processing_controller_1.processingRouter);
    apiV1.use('/admin/movies', publishing_controller_1.publishingRouter);
    apiV1.use('/playback', playback_controller_1.playbackRouter);
    apiV1.use('/user', user_controller_1.userRouter);
    apiV1.use('/user', user_mobile_controller_1.userMobileRouter);
    apiV1.use('/users/me', user_mobile_controller_1.userMobileRouter);
    apiV1.use('/home', home_controller_1.homeRouter);
    apiV1.use('/search', search_controller_1.searchRouter);
    apiV1.use('/discover', discover_controller_1.discoverRouter);
    apiV1.use('/people', people_controller_1.peopleRouter);
    apiV1.use('/genres', genres_controller_1.genresRouter);
    apiV1.use('/categories', categories_controller_1.categoriesRouter);
    apiV1.use('/recommendations', recommendation_controller_1.recommendationRouter);
    apiV1.use('/app', app_config_controller_1.appConfigRouter);
    apiV1.use('/admin/analytics', analytics_controller_1.analyticsRouter);
    apiV1.use('/storage', storage_controller_1.storageRouter);
    apiV1.use('/system', system_controller_1.systemRouter);
    app.use('/api/v1', apiV1);
    // 404 Handler
    app.use((req, res) => {
        return response_1.ResponseUtil.error(res, 404, 'ROUTE_NOT_FOUND', `Cannot ${req.method} ${req.originalUrl}`);
    });
    // Centralized Error Handling Middleware
    app.use(error_middleware_1.errorHandler);
    return app;
}
//# sourceMappingURL=app.js.map