import { Database } from '../../database/pool';
import { MovieFormatUtil, MovieCardDTO } from '../movies/movie-format.util';
import { RecommendationService } from '../recommendations/recommendation.service';
import { GenresCategoriesService } from '../genres/genres.service';

export interface UnifiedDiscoveryOptions {
  type?: 'trending' | 'popular' | 'top-rated' | 'latest' | 'most-watched' | 'hidden-gems';
  genre?: string;
  category?: string;
  language?: string;
  year?: number;
  timeWindow?: 'day' | 'week' | 'month';
  page?: number;
  limit?: number;
  userId?: string;
}

export class DiscoverService {
  /**
   * Returns browsing taxonomy metadata (genres and categories with live movie counts).
   */
  static async getTaxonomies() {
    const genres = await GenresCategoriesService.listGenres();
    const categories = await GenresCategoriesService.listCategories();
    return { genres, categories };
  }

  /**
   * Unified content discovery and catalog browsing engine.
   * Merges discovery rails, genre browsing, and editorial categories with composable filters.
   */
  static async getUnifiedDiscoveryFeed(options: UnifiedDiscoveryOptions): Promise<{
    activeFilter: {
      genre: any;
      category: any;
      type: string;
    };
    items: MovieCardDTO[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const page = Math.max(1, options.page || 1);
    const limit = Math.min(50, Math.max(1, options.limit || 20));
    const offset = (page - 1) * limit;
    const userContext = await RecommendationService.getUserContext(options.userId);

    const conditions: string[] = ["m.status = 'LIVE'", MovieFormatUtil.playableFilterSql('m')];
    const params: any[] = [];
    let pIdx = 1;

    let activeGenre: any = null;
    let activeCategory: any = null;

    // 1. Filter by Genre (slug or ID)
    if (options.genre && options.genre.trim()) {
      const g = options.genre.trim();
      const isNum = !isNaN(parseInt(g, 10));
      params.push(g);
      conditions.push(`EXISTS (
        SELECT 1 FROM movie_genres mg 
        JOIN genres g2 ON mg.genre_id = g2.id 
        WHERE mg.movie_id = m.id AND (${isNum ? `g2.id::text = $${pIdx} OR ` : ''}g2.slug = $${pIdx} OR g2.name ILIKE $${pIdx})
      )`);
      pIdx++;

      try {
        activeGenre = await GenresCategoriesService.getGenreById(g);
      } catch {
        activeGenre = { slug: g, name: g };
      }
    }

    // 2. Filter by Category (slug or ID)
    if (options.category && options.category.trim()) {
      const c = options.category.trim();
      const isNum = !isNaN(parseInt(c, 10));
      params.push(c);
      conditions.push(`EXISTS (
        SELECT 1 FROM movie_categories mc 
        JOIN categories c2 ON mc.category_id = c2.id 
        WHERE mc.movie_id = m.id AND (${isNum ? `c2.id::text = $${pIdx} OR ` : ''}c2.slug = $${pIdx} OR c2.name ILIKE $${pIdx})
      )`);
      pIdx++;

      try {
        activeCategory = await GenresCategoriesService.getCategoryById(c);
      } catch {
        activeCategory = { slug: c, name: c };
      }
    }

    // 3. Filter by Language
    if (options.language && options.language.trim()) {
      params.push(options.language.trim().toLowerCase());
      conditions.push(`LOWER(m.original_language) = $${pIdx}`);
      pIdx++;
    }

    // 4. Filter by Year
    if (options.year) {
      params.push(options.year);
      conditions.push(`EXTRACT(YEAR FROM m.release_date) = $${pIdx}`);
      pIdx++;
    }

    // 5. Sort / Discovery Type
    let orderBy = 'm.rating DESC, m.release_date DESC';
    const feedType = options.type || 'trending';

    switch (feedType) {
      case 'trending':
        orderBy = 'm.view_count DESC, m.published_at DESC';
        break;
      case 'popular':
        orderBy = 'm.view_count DESC, m.rating DESC';
        break;
      case 'top-rated':
        orderBy = 'm.rating DESC, m.release_date DESC';
        break;
      case 'latest':
        orderBy = 'm.release_date DESC, m.published_at DESC';
        break;
      case 'most-watched':
        orderBy = 'm.view_count DESC';
        break;
      case 'hidden-gems':
        conditions.push('m.rating >= 7.5');
        orderBy = 'm.rating DESC, m.view_count ASC';
        break;
    }

    const whereStr = conditions.join(' AND ');

    // Count Query
    const countRes = await Database.query(
      `SELECT COUNT(DISTINCT m.id) as total FROM movies m WHERE ${whereStr}`,
      params
    );
    const total = parseInt(countRes.rows[0].total, 10);

    // Items Query
    params.push(limit);
    const limitIdx = pIdx++;
    params.push(offset);
    const offsetIdx = pIdx++;

    const moviesRes = await Database.query(
      `SELECT m.*,
              COALESCE(
                (SELECT json_agg(g.name) 
                 FROM movie_genres mg 
                 JOIN genres g ON mg.genre_id = g.id 
                 WHERE mg.movie_id = m.id), '[]'::json
              ) as genres,
              (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count
       FROM movies m
       WHERE ${whereStr}
       ORDER BY ${orderBy}
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      params
    );

    const items = moviesRes.rows.map((row) => MovieFormatUtil.formatMovieCard(row, userContext));
    const totalPages = Math.ceil(total / limit) || 1;

    return {
      activeFilter: {
        genre: activeGenre,
        category: activeCategory,
        type: feedType,
      },
      items,
      total,
      page,
      totalPages,
    };
  }
}
