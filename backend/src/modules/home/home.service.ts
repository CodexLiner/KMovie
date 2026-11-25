import { Database } from '../../database/pool';
import { MovieFormatUtil, MovieCardDTO } from '../movies/movie-format.util';
import { RecommendationService } from '../recommendations/recommendation.service';
import { CollectionService } from '../collections/collection.service';
import { NotFoundError } from '../../core/errors';

export interface HeroBannerItem {
  id: string;
  title: string;
  description: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  logoUrl: string | null;
  releaseYear: number | null;
  runtime: number | null;
  ageRating: string;
  genres: string[];
  isPremium: boolean;
  isFeatured: boolean;
  trailerAvailable: boolean;
  primaryAction: 'PLAY' | 'VIEW_DETAILS';
  secondaryAction: 'ADD_TO_WATCHLIST' | 'VIEW_DETAILS';
  isInWatchlist: boolean;
}

export interface HomeSectionDTO {
  id: string;
  title: string;
  type: string;
  displayOrder: number;
  items: any[];
  totalAvailable?: number;
  hasMore: boolean;
  destination?: string;
}

export interface HomeScreenResponse {
  hero: {
    items: HeroBannerItem[];
  };
  sections: HomeSectionDTO[];
}

export class HomeService {
  /**
   * Generates the complete home screen payload for the mobile application.
   */
  static async getHomeScreen(userId?: string): Promise<HomeScreenResponse> {
    const userContext = await RecommendationService.getUserContext(userId);

    // 1. Fetch Hero Banner Items
    const heroRes = await Database.query(
      `SELECT m.*,
              COALESCE(
                (SELECT json_agg(g.name) 
                 FROM movie_genres mg 
                 JOIN genres g ON mg.genre_id = g.id 
                 WHERE mg.movie_id = m.id), '[]'::json
              ) as genres,
              (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count,
              (SELECT COUNT(*) FROM trailers t WHERE t.movie_id = m.id) as trailer_count
       FROM movies m
       WHERE m.status = 'LIVE' AND ${MovieFormatUtil.playableFilterSql('m')} AND (m.is_featured = TRUE OR m.rating >= 8.0)
       ORDER BY m.is_featured DESC, m.rating DESC, m.release_date DESC
       LIMIT 6`
    );

    // Fallback if not enough featured movies
    let heroRows = heroRes.rows;
    if (heroRows.length === 0) {
      const fallbackHero = await Database.query(
        `SELECT m.*,
                COALESCE(
                  (SELECT json_agg(g.name) 
                   FROM movie_genres mg 
                   JOIN genres g ON mg.genre_id = g.id 
                   WHERE mg.movie_id = m.id), '[]'::json
                ) as genres,
                (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count
         FROM movies m
         WHERE m.status = 'LIVE' AND ${MovieFormatUtil.playableFilterSql('m')}
         ORDER BY m.rating DESC, m.created_at DESC
         LIMIT 4`
      );
      heroRows = fallbackHero.rows;
    }

    const heroItems: HeroBannerItem[] = heroRows.map((row) => {
      const card = MovieFormatUtil.formatMovieCard(row, userContext);
      let logoUrl = null;
      if (row.logo_asset_id) {
        logoUrl = `/api/v1/storage/asset/${row.logo_asset_id}`;
      }
      return {
        id: card.id,
        title: card.title,
        description: card.overview,
        posterUrl: card.posterUrl,
        backdropUrl: card.backdropUrl,
        logoUrl,
        releaseYear: card.releaseYear,
        runtime: card.runtime,
        ageRating: card.ageRating,
        genres: card.genres,
        isPremium: card.isPremium,
        isFeatured: card.isFeatured,
        trailerAvailable: parseInt(row.trailer_count || '0', 10) > 0,
        primaryAction: 'PLAY',
        secondaryAction: card.isInWatchlist ? 'VIEW_DETAILS' : 'ADD_TO_WATCHLIST',
        isInWatchlist: card.isInWatchlist,
      };
    });

    // 2. Fetch Active Home Sections Configuration
    const sectionsConfigRes = await Database.query(
      `SELECT * FROM home_sections WHERE is_active = TRUE ORDER BY display_order ASC`
    );

    const sections: HomeSectionDTO[] = [];

    for (const sec of sectionsConfigRes.rows) {
      const sectionData = await this.resolveSectionData(sec, userId, userContext, 1, 10);
      if (sectionData && sectionData.items.length >= (sec.query_type === 'continue_watching' ? 1 : 2)) {
        sections.push(sectionData);
      }
    }

    const comingSoon = await this.getComingSoonSection(userContext, 1, 10, sections.length + 1);
    if (comingSoon && comingSoon.items.length > 0) {
      sections.push(comingSoon);
    }

    return {
      hero: {
        items: heroItems,
      },
      sections,
    };
  }

  /**
   * Resolves items for a specific section configuration.
   */
  private static async resolveSectionData(
    sec: any,
    userId: string | undefined,
    userContext: { watchlistIds: Set<string>; continueWatchingMap: Map<string, any> },
    page: number = 1,
    limit: number = 10
  ): Promise<HomeSectionDTO | null> {
    const offset = (page - 1) * limit;

    switch (sec.query_type) {
      case 'continue_watching': {
        if (!userId) return null;
        const cwRes = await Database.query(
          `SELECT m.*, wh.last_position_seconds, wh.total_duration_seconds, wh.completed, wh.episode_id,
                  e.episode_number, e.title as episode_title, s.season_number,
                  COALESCE(
                    (SELECT json_agg(g.name) 
                     FROM movie_genres mg 
                     JOIN genres g ON mg.genre_id = g.id 
                     WHERE mg.movie_id = m.id), '[]'::json
                  ) as genres,
                  (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count
           FROM watch_history wh
           JOIN movies m ON wh.movie_id = m.id
           LEFT JOIN episodes e ON wh.episode_id = e.id
           LEFT JOIN seasons s ON e.season_id = s.id
           WHERE wh.user_id = $1
             AND m.status = 'LIVE'
             AND wh.completed = FALSE
             AND wh.last_position_seconds > 0
             AND (
               COALESCE(NULLIF(wh.total_duration_seconds, 0), m.runtime_minutes * 60, 0) = 0
               OR (wh.last_position_seconds::float / GREATEST(COALESCE(NULLIF(wh.total_duration_seconds, 0), m.runtime_minutes * 60, 1), 1)::float) < 0.90
             )
           ORDER BY wh.updated_at DESC
           LIMIT $2 OFFSET $3`,
          [userId, limit, offset]
        );

        const items = cwRes.rows.map((r) => MovieFormatUtil.formatMovieCard(r, userContext));
        return {
          id: sec.id,
          title: sec.title,
          type: 'continue_watching',
          displayOrder: sec.display_order,
          items,
          hasMore: items.length >= limit,
          destination: '/users/me/continue-watching',
        };
      }

      case 'trending':
      case 'popular':
      case 'top_rated':
      case 'latest':
      case 'most_watched':
      case 'hidden_gems': {
        const feedKey = sec.query_type.replace('_', '-') as any;
        const feed = await RecommendationService.getDiscoveryFeed(feedKey, 'week', page, limit, userId);
        return {
          id: sec.id,
          title: sec.title,
          type: 'movie_carousel',
          displayOrder: sec.display_order,
          items: feed.items,
          totalAvailable: feed.total,
          hasMore: feed.total > page * limit,
          destination: `/discover/${feedKey}`,
        };
      }

      case 'recommended': {
        const feed = await RecommendationService.getDiscoveryFeed('top-rated', 'month', page, limit, userId);
        return {
          id: sec.id,
          title: sec.title,
          type: 'movie_carousel',
          displayOrder: sec.display_order,
          items: feed.items,
          totalAvailable: feed.total,
          hasMore: feed.total > page * limit,
          destination: '/recommendations',
        };
      }

      case 'genre': {
        const genreSlug = sec.query_param || 'action';
        const genreRes = await Database.query(
          `SELECT m.*,
                  COALESCE(
                    (SELECT json_agg(g.name) 
                     FROM movie_genres mg 
                     JOIN genres g ON mg.genre_id = g.id 
                     WHERE mg.movie_id = m.id), '[]'::json
                  ) as genres,
                  (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count
           FROM movies m
           JOIN movie_genres mg ON m.id = mg.movie_id
           JOIN genres g ON mg.genre_id = g.id
           WHERE m.status = 'LIVE' AND g.slug = $1 AND ${MovieFormatUtil.playableFilterSql('m')}
           ORDER BY m.rating DESC, m.view_count DESC
           LIMIT $2 OFFSET $3`,
          [genreSlug, limit, offset]
        );

        const items = genreRes.rows.map((r) => MovieFormatUtil.formatMovieCard(r, userContext));
        return {
          id: sec.id,
          title: sec.title,
          type: 'movie_carousel',
          displayOrder: sec.display_order,
          items,
          hasMore: items.length >= limit,
          destination: `/genres/${genreSlug}/movies`,
        };
      }

      case 'recently_added': {
        const countRes = await Database.query(
          `SELECT COUNT(*) as total FROM movies m WHERE m.status = 'LIVE' AND ${MovieFormatUtil.playableFilterSql('m')}`
        );
        const total = parseInt(countRes.rows[0].total, 10);

        const recentRes = await Database.query(
          `SELECT m.*,
                  COALESCE(
                    (SELECT json_agg(g.name) 
                     FROM movie_genres mg 
                     JOIN genres g ON mg.genre_id = g.id 
                     WHERE mg.movie_id = m.id), '[]'::json
                  ) as genres,
                  (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count
           FROM movies m
           WHERE m.status = 'LIVE' AND ${MovieFormatUtil.playableFilterSql('m')}
           ORDER BY m.published_at DESC NULLS LAST, m.created_at DESC
           LIMIT $1 OFFSET $2`,
          [limit, offset]
        );

        const items = recentRes.rows.map((r) => MovieFormatUtil.formatMovieCard(r, userContext));
        return {
          id: sec.id,
          title: sec.title,
          type: 'movie_carousel',
          displayOrder: sec.display_order,
          items,
          totalAvailable: total,
          hasMore: total > page * limit,
          destination: '/discover?type=latest',
        };
      }

      case 'favorite_genres': {
        const feed = await RecommendationService.getDiscoveryFeed('popular', 'month', page, limit, userId);
        return {
          id: sec.id,
          title: sec.title,
          type: 'movie_carousel',
          displayOrder: sec.display_order,
          items: feed.items,
          totalAvailable: feed.total,
          hasMore: feed.total > page * limit,
        };
      }

      case 'premium': {
        const premRes = await Database.query(
          `SELECT m.*,
                  COALESCE(
                    (SELECT json_agg(g.name) 
                     FROM movie_genres mg 
                     JOIN genres g ON mg.genre_id = g.id 
                     WHERE mg.movie_id = m.id), '[]'::json
                  ) as genres,
                  (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count
           FROM movies m
           WHERE m.status = 'LIVE' AND m.is_premium = TRUE AND ${MovieFormatUtil.playableFilterSql('m')}
           ORDER BY m.rating DESC, m.view_count DESC
           LIMIT $1 OFFSET $2`,
          [limit, offset]
        );
        const items = premRes.rows.map((r) => MovieFormatUtil.formatMovieCard(r, userContext));
        return {
          id: sec.id,
          title: sec.title,
          type: 'movie_carousel',
          displayOrder: sec.display_order,
          items,
          hasMore: items.length >= limit,
        };
      }

      case 'free': {
        const freeRes = await Database.query(
          `SELECT m.*,
                  COALESCE(
                    (SELECT json_agg(g.name) 
                     FROM movie_genres mg 
                     JOIN genres g ON mg.genre_id = g.id 
                     WHERE mg.movie_id = m.id), '[]'::json
                  ) as genres,
                  (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count
           FROM movies m
           WHERE m.status = 'LIVE' AND m.is_premium = FALSE AND ${MovieFormatUtil.playableFilterSql('m')}
           ORDER BY m.rating DESC, m.view_count DESC
           LIMIT $1 OFFSET $2`,
          [limit, offset]
        );
        const items = freeRes.rows.map((r) => MovieFormatUtil.formatMovieCard(r, userContext));
        return {
          id: sec.id,
          title: sec.title,
          type: 'movie_carousel',
          displayOrder: sec.display_order,
          items,
          hasMore: items.length >= limit,
        };
      }

      case 'collections': {
        const collections = await CollectionService.listCollections(false);
        const sliced = collections.slice(offset, offset + limit);

        return {
          id: sec.id,
          title: sec.title,
          type: 'collection_carousel',
          displayOrder: sec.display_order,
          items: sliced,
          totalAvailable: collections.length,
          hasMore: collections.length > offset + limit,
          destination: '/collections',
        };
      }

      default:
        return null;
    }
  }

  /**
   * Independent section pagination endpoint.
   */
  static async getSectionItems(
    sectionId: string,
    page: number = 1,
    limit: number = 20,
    userId?: string
  ): Promise<HomeSectionDTO> {
    const userContext = await RecommendationService.getUserContext(userId);
    if (sectionId === 'coming_soon') {
      return (await this.getComingSoonSection(userContext, page, limit, 999)) || {
        id: 'coming_soon',
        title: 'Coming Soon',
        type: 'movie_carousel',
        displayOrder: 999,
        items: [],
        hasMore: false,
      };
    }

    const secRes = await Database.query(
      `SELECT * FROM home_sections WHERE id = $1 AND is_active = TRUE`,
      [sectionId]
    );

    if (secRes.rowCount === 0) {
      throw new NotFoundError(`Home screen section '${sectionId}' not found`);
    }

    const section = await this.resolveSectionData(secRes.rows[0], userId, userContext, page, limit);

    if (!section) {
      return {
        id: sectionId,
        title: secRes.rows[0].title,
        type: secRes.rows[0].section_type,
        displayOrder: secRes.rows[0].display_order,
        items: [],
        hasMore: false,
      };
    }

    return section;
  }

  /**
   * Returns LIVE titles that do not yet have playable video (for the "Coming Soon" rail).
   */
  private static async getComingSoonSection(
    userContext: { watchlistIds: Set<string>; continueWatchingMap: Map<string, any> },
    page: number = 1,
    limit: number = 10,
    displayOrder: number = 999
  ): Promise<HomeSectionDTO | null> {
    const offset = (page - 1) * limit;
    const countRes = await Database.query(
      `SELECT COUNT(*) as total FROM movies m WHERE m.status = 'LIVE' AND NOT ${MovieFormatUtil.playableFilterSql('m')}`
    );
    const total = parseInt(countRes.rows[0]?.total || '0', 10);
    if (total === 0) return null;

    const res = await Database.query(
      `SELECT m.*,
              COALESCE(
                (SELECT json_agg(g.name)
                 FROM movie_genres mg
                 JOIN genres g ON mg.genre_id = g.id
                 WHERE mg.movie_id = m.id), '[]'::json
              ) as genres,
              0 as rendition_count,
              FALSE as has_playable_episode
       FROM movies m
       WHERE m.status = 'LIVE' AND NOT ${MovieFormatUtil.playableFilterSql('m')}
       ORDER BY m.release_date DESC NULLS LAST, m.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const items = res.rows.map((r) => MovieFormatUtil.formatMovieCard(r, userContext));
    return {
      id: 'coming_soon',
      title: 'Coming Soon',
      type: 'movie_carousel',
      displayOrder,
      items,
      totalAvailable: total,
      hasMore: total > page * limit,
    };
  }
}
