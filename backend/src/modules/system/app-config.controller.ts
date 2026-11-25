import { Router, Request, Response, NextFunction } from 'express';
import { ResponseUtil } from '../../core/response';
import { Database } from '../../database/pool';
import { SearchService } from '../search/search.service';
import { AdsService } from '../ads/ads.service';

export const appConfigRouter = Router();

/**
 * GET /api/v1/app/config
 * App bootstrapping configuration, feature flags, qualities, genres, search filters, and version info.
 * Bundling search filters here eliminates extra client HTTP calls on search tab open.
 */
appConfigRouter.get('/config', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const genresRes = await Database.query(`SELECT id, name, slug FROM genres ORDER BY name ASC`);
    const categoriesRes = await Database.query(`SELECT id, name, slug, description FROM categories ORDER BY name ASC`);
    const searchFilters = await SearchService.getAvailableFilters();
    const adsSettings = await AdsService.getSettings();

    const config = {
      app: {
        minSupportedVersion: '1.0.0',
        latestVersion: '1.2.0',
        forceUpdate: false,
        updateMessage: 'A new version of KMovie is available. Update now for the best experience.',
        storeUrl: 'market://details?id=com.kmovie.app',
      },
      playback: {
        supportedQualities: ['360p', '480p', '720p', '1080p'],
        defaultQuality: 'auto',
        heartbeatIntervalSeconds: 15,
        bufferConfig: {
          minBufferMs: 15000,
          maxBufferMs: 50000,
          bufferForPlaybackMs: 2500,
          bufferForPlaybackAfterRebufferMs: 5000,
        },
      },
      features: {
        downloadsEnabled: true,
        pipEnabled: true,
        backgroundPlaybackEnabled: false,
        subtitlesEnabled: true,
        offlineModeEnabled: true,
        socialSharingEnabled: true,
      },
      localization: {
        defaultLanguage: 'en',
        supportedLanguages: [
          { code: 'en', name: 'English' },
          { code: 'ko', name: 'Korean (한국어)' },
          { code: 'ja', name: 'Japanese (日本語)' },
          { code: 'es', name: 'Spanish (Español)' },
          { code: 'fr', name: 'French (Français)' },
          { code: 'de', name: 'German (Deutsch)' },
          { code: 'hi', name: 'Hindi (हिन्दी)' },
        ],
      },
      contentCatalog: {
        genres: genresRes.rows,
        categories: categoriesRes.rows,
      },
      searchFilters,
      ads: {
        enabled: adsSettings.adsEnabled,
        hideForPremiumUsers: adsSettings.hideForPremium,
        provider: adsSettings.provider,
        preRollEnabled: adsSettings.preRollEnabled,
        midRollEnabled: adsSettings.midRollEnabled,
        postRollEnabled: adsSettings.postRollEnabled,
        midRollIntervalSeconds: adsSettings.midRollIntervalSeconds,
        skipOffsetSeconds: adsSettings.skipOffsetSeconds,
      },
      maintenance: {
        inMaintenance: false,
        title: null,
        message: null,
      },
    };

    return ResponseUtil.success(res, config, 200);
  } catch (err) {
    next(err);
  }
});
