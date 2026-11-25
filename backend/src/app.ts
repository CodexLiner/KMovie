import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { authRouter } from './modules/auth/auth.controller';
import { tmdbRouter } from './modules/tmdb/tmdb.controller';
import { movieRouter } from './modules/movies/movie.controller';
import { collectionRouter } from './modules/collections/collection.controller';
import { uploadRouter } from './modules/uploads/upload.controller';
import { processingRouter } from './modules/processing/processing.controller';
import { publishingRouter } from './modules/publishing/publishing.controller';
import { playbackRouter } from './modules/playback/playback.controller';
import { userMobileRouter } from './modules/user/user-mobile.controller';
import { homeRouter } from './modules/home/home.controller';
import { searchRouter } from './modules/search/search.controller';
import { discoverRouter } from './modules/search/discover.controller';
import { peopleRouter } from './modules/people/people.controller';
import { genresRouter } from './modules/genres/genres.controller';
import { categoriesRouter } from './modules/genres/categories.controller';
import { recommendationRouter } from './modules/recommendations/recommendation.controller';
import { appConfigRouter } from './modules/system/app-config.controller';
import { analyticsRouter } from './modules/analytics/analytics.controller';
import { adsAdminRouter } from './modules/ads/ads.controller';
import { storageRouter } from './modules/storage/storage.controller';
import { systemRouter } from './modules/system/system.controller';
import { errorHandler } from './middleware/error.middleware';
import { ResponseUtil } from './core/response';

export function createApp(): express.Application {
  const app = express();

  // Global Middlewares
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    })
  );
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.raw({ type: 'application/octet-stream', limit: '100mb' }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Root Health Check
  app.get('/health', (req, res) => {
    return ResponseUtil.success(res, {
      status: 'UP',
      service: 'kmovie-backend',
      timestamp: new Date().toISOString(),
    });
  });

  // Mount Feature Routers under /api/v1
  const apiV1 = express.Router();
  apiV1.use('/auth', authRouter);
  apiV1.use('/admin/tmdb', tmdbRouter);
  apiV1.use('/movies', movieRouter);
  apiV1.use('/collections', collectionRouter);
  apiV1.use('/admin/uploads', uploadRouter);
  apiV1.use('/admin/processing', processingRouter);
  apiV1.use('/admin/movies', publishingRouter);
  apiV1.use('/playback', playbackRouter);
  apiV1.use('/user', userMobileRouter);
  apiV1.use('/users/me', userMobileRouter);
  apiV1.use('/home', homeRouter);
  apiV1.use('/search', searchRouter);
  apiV1.use('/discover', discoverRouter);
  apiV1.use('/people', peopleRouter);
  apiV1.use('/genres', genresRouter);
  apiV1.use('/categories', categoriesRouter);
  apiV1.use('/recommendations', recommendationRouter);
  apiV1.use('/app', appConfigRouter);
  apiV1.use('/admin/analytics', analyticsRouter);
  apiV1.use('/admin/ads', adsAdminRouter);
  apiV1.use('/storage', storageRouter);
  apiV1.use('/system', systemRouter);

  app.use('/api/v1', apiV1);

  // 404 Handler
  app.use((req, res) => {
    return ResponseUtil.error(res, 404, 'ROUTE_NOT_FOUND', `Cannot ${req.method} ${req.originalUrl}`);
  });

  // Centralized Error Handling Middleware
  app.use(errorHandler);

  return app;
}

