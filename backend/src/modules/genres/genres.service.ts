import { Database } from '../../database/pool';
import { MovieFormatUtil, MovieCardDTO } from '../movies/movie-format.util';
import { RecommendationService } from '../recommendations/recommendation.service';
import { NotFoundError } from '../../core/errors';

export class GenresCategoriesService {
  static async listGenres() {
    const res = await Database.query(
      `SELECT g.id, g.name, g.slug,
              COUNT(mg.movie_id) as movie_count
       FROM genres g
       LEFT JOIN movie_genres mg ON g.id = mg.genre_id
       LEFT JOIN movies m ON mg.movie_id = m.id AND m.status = 'LIVE'
       GROUP BY g.id, g.name, g.slug
       ORDER BY g.name ASC`
    );
    return res.rows.map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      movieCount: parseInt(r.movie_count, 10),
    }));
  }

  static async getGenreById(genreIdOrSlug: string) {
    const isNum = !isNaN(parseInt(genreIdOrSlug, 10));
    const where = isNum ? 'g.id = $1 OR g.slug = $2' : 'g.slug = $1';
    const params = isNum ? [parseInt(genreIdOrSlug, 10), genreIdOrSlug] : [genreIdOrSlug];

    const res = await Database.query(
      `SELECT g.id, g.name, g.slug,
              COUNT(mg.movie_id) as movie_count
       FROM genres g
       LEFT JOIN movie_genres mg ON g.id = mg.genre_id
       LEFT JOIN movies m ON mg.movie_id = m.id AND m.status = 'LIVE'
       WHERE ${where}
       GROUP BY g.id, g.name, g.slug`,
      params
    );

    if (res.rowCount === 0) {
      throw new NotFoundError(`Genre '${genreIdOrSlug}' not found`);
    }

    const row = res.rows[0];
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      movieCount: parseInt(row.movie_count, 10),
    };
  }

  static async getMoviesByGenre(
    genreIdOrSlug: string,
    page: number = 1,
    limit: number = 20,
    userId?: string
  ): Promise<{ genre: any; items: MovieCardDTO[]; total: number; page: number; totalPages: number }> {
    const genre = await this.getGenreById(genreIdOrSlug);
    const offset = (page - 1) * limit;
    const userContext = await RecommendationService.getUserContext(userId);

    const isNum = !isNaN(parseInt(genreIdOrSlug, 10));
    const where = isNum ? 'g.id = $1 OR g.slug = $2' : 'g.slug = $1';
    const params = isNum ? [parseInt(genreIdOrSlug, 10), genreIdOrSlug] : [genreIdOrSlug];

    const countRes = await Database.query(
      `SELECT COUNT(DISTINCT m.id) as total
       FROM movies m
       JOIN movie_genres mg ON m.id = mg.movie_id
       JOIN genres g ON mg.genre_id = g.id
       WHERE m.status = 'LIVE' AND (${where}) AND ${MovieFormatUtil.playableFilterSql('m')}`,
      params
    );
    const total = parseInt(countRes.rows[0].total, 10);

    const queryParams = [...params, limit, offset];
    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;

    const moviesRes = await Database.query(
      `SELECT m.*,
              COALESCE(
                (SELECT json_agg(g.name) 
                 FROM movie_genres mg2 
                 JOIN genres g ON mg2.genre_id = g.id 
                 WHERE mg2.movie_id = m.id), '[]'::json
              ) as genres,
              (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count
       FROM movies m
       JOIN movie_genres mg ON m.id = mg.movie_id
       JOIN genres g ON mg.genre_id = g.id
       WHERE m.status = 'LIVE' AND (${where}) AND ${MovieFormatUtil.playableFilterSql('m')}
       ORDER BY m.rating DESC, m.release_date DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      queryParams
    );

    const items = moviesRes.rows.map((r) => MovieFormatUtil.formatMovieCard(r, userContext));
    const totalPages = Math.ceil(total / limit) || 1;

    return { genre, items, total, page, totalPages };
  }

  static async listCategories() {
    const res = await Database.query(
      `SELECT c.id, c.name, c.slug, c.description, c.display_order,
              COUNT(mc.movie_id) as movie_count
       FROM categories c
       LEFT JOIN movie_categories mc ON c.id = mc.category_id
       LEFT JOIN movies m ON mc.movie_id = m.id AND m.status = 'LIVE'
       GROUP BY c.id, c.name, c.slug, c.description, c.display_order
       ORDER BY c.display_order ASC, c.name ASC`
    );
    return res.rows.map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      description: r.description,
      displayOrder: r.display_order,
      movieCount: parseInt(r.movie_count, 10),
    }));
  }

  static async getCategoryById(categoryIdOrSlug: string) {
    const isNum = !isNaN(parseInt(categoryIdOrSlug, 10));
    const where = isNum ? 'c.id = $1 OR c.slug = $2' : 'c.slug = $1';
    const params = isNum ? [parseInt(categoryIdOrSlug, 10), categoryIdOrSlug] : [categoryIdOrSlug];

    const res = await Database.query(
      `SELECT c.id, c.name, c.slug, c.description, c.display_order,
              COUNT(mc.movie_id) as movie_count
       FROM categories c
       LEFT JOIN movie_categories mc ON c.id = mc.category_id
       LEFT JOIN movies m ON mc.movie_id = m.id AND m.status = 'LIVE'
       WHERE ${where}
       GROUP BY c.id, c.name, c.slug, c.description, c.display_order`,
      params
    );

    if (res.rowCount === 0) {
      throw new NotFoundError(`Category '${categoryIdOrSlug}' not found`);
    }

    const row = res.rows[0];
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      displayOrder: row.display_order,
      movieCount: parseInt(row.movie_count, 10),
    };
  }

  static async getMoviesByCategory(
    categoryIdOrSlug: string,
    page: number = 1,
    limit: number = 20,
    userId?: string
  ): Promise<{ category: any; items: MovieCardDTO[]; total: number; page: number; totalPages: number }> {
    const category = await this.getCategoryById(categoryIdOrSlug);
    const offset = (page - 1) * limit;
    const userContext = await RecommendationService.getUserContext(userId);

    const isNum = !isNaN(parseInt(categoryIdOrSlug, 10));
    const where = isNum ? 'c.id = $1 OR c.slug = $2' : 'c.slug = $1';
    const params = isNum ? [parseInt(categoryIdOrSlug, 10), categoryIdOrSlug] : [categoryIdOrSlug];

    const countRes = await Database.query(
      `SELECT COUNT(DISTINCT m.id) as total
       FROM movies m
       JOIN movie_categories mc ON m.id = mc.movie_id
       JOIN categories c ON mc.category_id = c.id
       WHERE m.status = 'LIVE' AND (${where}) AND ${MovieFormatUtil.playableFilterSql('m')}`,
      params
    );
    const total = parseInt(countRes.rows[0].total, 10);

    const queryParams = [...params, limit, offset];
    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;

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
       JOIN movie_categories mc ON m.id = mc.movie_id
       JOIN categories c ON mc.category_id = c.id
       WHERE m.status = 'LIVE' AND (${where}) AND ${MovieFormatUtil.playableFilterSql('m')}
       ORDER BY m.rating DESC, m.release_date DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      queryParams
    );

    const items = moviesRes.rows.map((r) => MovieFormatUtil.formatMovieCard(r, userContext));
    const totalPages = Math.ceil(total / limit) || 1;

    return { category, items, total, page, totalPages };
  }
}
