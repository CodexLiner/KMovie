import { Database } from '../../database/pool';
import { MovieFormatUtil, MovieCardDTO } from '../movies/movie-format.util';
import { RecommendationService } from '../recommendations/recommendation.service';
import { NotFoundError } from '../../core/errors';

export interface PersonDetailsDTO {
  id: string;
  name: string;
  department: string;
  characterName?: string;
  profileUrl?: string | null;
  movieCount: number;
  movies: (MovieCardDTO & { characterName?: string })[];
}

export class PeopleService {
  /**
   * Fetches movies featuring a specific actor or crew member.
   */
  static async getPersonMovies(
    personIdOrName: string,
    page: number = 1,
    limit: number = 20,
    userId?: string
  ): Promise<PersonDetailsDTO> {
    const offset = (page - 1) * limit;
    const userContext = await RecommendationService.getUserContext(userId);

    // 1. Resolve Person Name & Profile from movie_cast
    let personName = personIdOrName;
    let profilePath = null;
    let characterName = null;

    // Check if UUID
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(personIdOrName);
    if (isUuid) {
      const castLookup = await Database.query(
        `SELECT name, character_name, profile_path FROM movie_cast WHERE id = $1 LIMIT 1`,
        [personIdOrName]
      );
      if (castLookup.rowCount && castLookup.rows[0]) {
        personName = castLookup.rows[0].name;
        profilePath = castLookup.rows[0].profile_path;
        characterName = castLookup.rows[0].character_name;
      }
    }

    // 2. Query all published movies featuring this person
    const countRes = await Database.query(
      `SELECT COUNT(DISTINCT m.id) as total
       FROM movies m
       JOIN movie_cast mc ON m.id = mc.movie_id
       WHERE m.status = 'LIVE' AND mc.name ILIKE $1 AND ${MovieFormatUtil.playableFilterSql('m')} AND ${MovieFormatUtil.playableFilterSql('m')}`,
      [personName]
    );
    const total = parseInt(countRes.rows[0].total, 10);

    const moviesRes = await Database.query(
      `SELECT m.*, mc.character_name,
              COALESCE(
                (SELECT json_agg(g.name) 
                 FROM movie_genres mg 
                 JOIN genres g ON mg.genre_id = g.id 
                 WHERE mg.movie_id = m.id), '[]'::json
              ) as genres,
              (SELECT COUNT(*) FROM video_renditions vr JOIN video_files vf ON vr.video_file_id = vf.id WHERE vf.movie_id = m.id) as rendition_count
       FROM movies m
       JOIN movie_cast mc ON m.id = mc.movie_id
       WHERE m.status = 'LIVE' AND mc.name ILIKE $1 AND ${MovieFormatUtil.playableFilterSql('m')}
       ORDER BY m.rating DESC, m.release_date DESC
       LIMIT $2 OFFSET $3`,
      [personName, limit, offset]
    );

    const movies = moviesRes.rows.map((r) => {
      const card = MovieFormatUtil.formatMovieCard(r, userContext);
      return {
        ...card,
        characterName: r.character_name || undefined,
      };
    });

    return {
      id: personIdOrName,
      name: personName,
      department: 'Acting',
      characterName: characterName || undefined,
      profileUrl: profilePath ? (profilePath.startsWith('http') ? profilePath : `/api/v1/storage/asset/${profilePath}`) : null,
      movieCount: total,
      movies,
    };
  }

  /**
   * Fetches movies directed by a specific director.
   */
  static async getDirectedMovies(
    directorNameOrId: string,
    excludeMovieId?: string,
    page: number = 1,
    limit: number = 20,
    userId?: string
  ): Promise<{ director: string; movieCount: number; movies: MovieCardDTO[] }> {
    const offset = (page - 1) * limit;
    const userContext = await RecommendationService.getUserContext(userId);

    let directorName = directorNameOrId;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(directorNameOrId);
    if (isUuid) {
      const dLookup = await Database.query(
        `SELECT director FROM movies WHERE id = $1 AND director IS NOT NULL LIMIT 1`,
        [directorNameOrId]
      );
      if (dLookup.rowCount && dLookup.rows[0].director) {
        directorName = dLookup.rows[0].director;
      } else {
        const cLookup = await Database.query(
          `SELECT name FROM movie_cast WHERE id = $1 LIMIT 1`,
          [directorNameOrId]
        );
        if (cLookup.rowCount && cLookup.rows[0].name) {
          directorName = cLookup.rows[0].name;
        }
      }
    }

    let excludeClause = '';
    const queryParams: any[] = [`%${directorName}%`, limit, offset];
    if (excludeMovieId) {
      excludeClause = `AND m.id != $4`;
      queryParams.push(excludeMovieId);
    }

    const countRes = await Database.query(
      `SELECT COUNT(*) as total FROM movies m WHERE m.status = 'LIVE' AND m.director ILIKE $1 AND ${MovieFormatUtil.playableFilterSql('m')} ${excludeClause}`,
      excludeMovieId ? [`%${directorName}%`, excludeMovieId] : [`%${directorName}%`]
    );
    const movieCount = parseInt(countRes.rows[0].total, 10);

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
       WHERE m.status = 'LIVE' AND m.director ILIKE $1 AND ${MovieFormatUtil.playableFilterSql('m')} ${excludeClause}
       ORDER BY m.rating DESC, m.release_date DESC
       LIMIT $2 OFFSET $3`,
      queryParams
    );

    const movies = moviesRes.rows.map((r) => MovieFormatUtil.formatMovieCard(r, userContext));

    return {
      director: directorName,
      movieCount,
      movies,
    };
  }

  /**
   * Unified composite person profile returning metadata, acting credits, and directing credits.
   */
  static async getPersonProfile(
    personIdOrName: string,
    page: number = 1,
    limit: number = 20,
    userId?: string
  ) {
    const actingData = await this.getPersonMovies(personIdOrName, page, limit, userId);
    const directingData = await this.getDirectedMovies(personIdOrName, undefined, page, limit, userId);

    return {
      person: {
        id: actingData.id,
        name: actingData.name,
        profileUrl: actingData.profileUrl,
        totalActingCredits: actingData.movieCount,
        totalDirectingCredits: directingData.movieCount,
      },
      acting: actingData.movies,
      directing: directingData.movies,
    };
  }
}
