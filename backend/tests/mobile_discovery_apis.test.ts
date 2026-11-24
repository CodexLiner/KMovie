import request from 'supertest';
import { createApp } from '../src/app';
import { Database } from '../src/database/pool';
import { runMigrations } from '../src/database/migrate';
import { seedDatabase } from '../src/database/seed';

const app = createApp();

let adminToken: string;
let userToken: string;
let testMovieId: string;
let secondMovieId: string;
let testPersonId: string;
let testGenreId: string;
let testCategoryId: string;

beforeAll(async () => {
  await runMigrations();
  await seedDatabase();

  // Admin login
  const adminLogin = await request(app)
    .post('/api/v1/auth/admin/login')
    .send({
      email: 'superadmin@kmovie.com',
      password: 'SuperAdminSecret123!',
    });
  adminToken = adminLogin.body.data.accessToken;

  // Viewer login
  const userLogin = await request(app)
    .post('/api/v1/auth/user/login')
    .send({
      email: 'viewer@kmovie.com',
      password: 'ViewerSecret123!',
      deviceId: 'mobile-test-device-01',
      deviceName: 'Pixel 8 Pro',
      deviceType: 'ANDROID_MOBILE',
    });
  userToken = userLogin.body.data.accessToken;

  // Insert test genre
  const genreRes = await Database.query(
    `INSERT INTO genres (name, slug) VALUES ('Sci-Fi Test', 'sci-fi-test')
     ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING id`
  );
  testGenreId = genreRes.rows[0].id;

  // Insert test category
  const catRes = await Database.query(
    `INSERT INTO categories (name, slug, description) VALUES ('Blockbusters', 'blockbusters', 'Biggest box office hits')
     ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING id`
  );
  testCategoryId = catRes.rows[0].id;

  // Insert test movie 1
  const mRes = await Database.query(
    `INSERT INTO movies (title, original_title, overview, status, release_date, runtime_minutes, director, rating, view_count, keywords, age_rating)
     VALUES ('Inception Reborn', 'Inception Reborn', 'A mind-bending journey inside dreams', 'LIVE', '2025-06-15', 148, 'Christopher Nolan Test', 8.8, 5000, ARRAY['dreams', 'heist', 'subconscious'], 'PG-13')
     RETURNING id`
  );
  testMovieId = mRes.rows[0].id;

  // Insert test movie 2
  const m2Res = await Database.query(
    `INSERT INTO movies (title, original_title, overview, status, release_date, runtime_minutes, director, rating, view_count, keywords, age_rating)
     VALUES ('Interstellar Horizon', 'Interstellar Horizon', 'A voyage through a wormhole near Saturn', 'LIVE', '2024-11-07', 169, 'Christopher Nolan Test', 8.7, 8500, ARRAY['space', 'wormhole', 'black-hole'], 'PG-13')
     RETURNING id`
  );
  secondMovieId = m2Res.rows[0].id;

  // Insert cast
  const castRes = await Database.query(
    `INSERT INTO movie_cast (movie_id, name, character_name, profile_path, cast_order)
     VALUES ($1, 'Christopher Nolan Test', 'Dom Cobb', '/path/to/nolan.jpg', 0)
     RETURNING id`,
    [testMovieId]
  );
  testPersonId = castRes.rows[0].id;

  // Link genre and category
  await Database.query(`INSERT INTO movie_genres (movie_id, genre_id) VALUES ($1, $2), ($3, $2) ON CONFLICT DO NOTHING`, [
    testMovieId,
    testGenreId,
    secondMovieId,
  ]);
  await Database.query(`INSERT INTO movie_categories (movie_id, category_id) VALUES ($1, $2), ($3, $2) ON CONFLICT DO NOTHING`, [
    testMovieId,
    testCategoryId,
    secondMovieId,
  ]);

  // Insert sample trailer
  await Database.query(
    `INSERT INTO trailers (movie_id, title, storage_key, duration_seconds)
     VALUES ($1, 'Official Theatrical Trailer', 'trailer-1', 145)`,
    [testMovieId]
  );
});

describe('Mobile Application Content Discovery & Streaming APIs', () => {
  describe('1. Mobile App Bootstrap & Configuration API', () => {
    it('GET /api/v1/app/config - returns application configuration and metadata', async () => {
      const res = await request(app).get('/api/v1/app/config');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('app');
      expect(res.body.data.app).toHaveProperty('minSupportedVersion');
      expect(res.body.data.playback.supportedQualities).toContain('1080p');
      expect(res.body.data.features.downloadsEnabled).toBe(true);
      expect(res.body.data.contentCatalog).toHaveProperty('genres');
      expect(res.body.data.contentCatalog).toHaveProperty('categories');
      // Consolidated: Search filter facets are pre-loaded in app config
      expect(res.body.data).toHaveProperty('searchFilters');
      expect(res.body.data.searchFilters).toHaveProperty('genres');
      expect(res.body.data.searchFilters).toHaveProperty('sortOptions');
    });
  });

  describe('2. Home Screen APIs', () => {
    it('GET /api/v1/home (Anonymous) - returns featured hero and active rails', async () => {
      const res = await request(app).get('/api/v1/home');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('hero');
      expect(res.body.data).toHaveProperty('sections');
      expect(Array.isArray(res.body.data.sections)).toBe(true);
      expect(res.body.data.sections.length).toBeGreaterThan(0);

      const section = res.body.data.sections[0];
      expect(section).toHaveProperty('id');
      expect(section).toHaveProperty('title');
      expect(section).toHaveProperty('type');
      expect(section).toHaveProperty('items');
    });

    it('GET /api/v1/home (Authenticated) - includes continue watching & personalized items', async () => {
      const res = await request(app)
        .get('/api/v1/home')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('sections');
    });

    it('GET /api/v1/home/sections/:sectionId/items - paginates section content', async () => {
      const res = await request(app).get('/api/v1/home/sections/trending/items?page=1&limit=5');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data).toHaveProperty('items');
      expect(res.body.data).toHaveProperty('totalAvailable');
      expect(res.body.data).toHaveProperty('hasMore');
    });
  });

  describe('3. Movie Details & Similar Content APIs', () => {
    it('GET /api/v1/movies/:movieId - returns comprehensive Netflix-style movie details', async () => {
      const res = await request(app)
        .get(`/api/v1/movies/${testMovieId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const data = res.body.data;
      const movie = data.movie;

      // Basic Movie Info
      expect(movie.id).toBe(testMovieId);
      expect(movie.title).toBe('Inception Reborn');
      expect(movie.runtime).toBe(148);
      expect(movie.ageRating).toBe('PG-13');

      // Cast & Crew
      expect(Array.isArray(data.cast)).toBe(true);
      expect(data.cast.length).toBeGreaterThan(0);
      expect(movie.director).toBe('Christopher Nolan Test');

      // Media capabilities (safe, no internal storage keys exposed)
      expect(data).toHaveProperty('media');
      expect(data.media).toHaveProperty('playbackAvailable');
      expect(data.media).toHaveProperty('streamingQualities');
      expect(data.media).toHaveProperty('trailers');
      expect(data.movie).not.toHaveProperty('storage_key');
      expect(data.movie).not.toHaveProperty('encryption_key');

      // User Context
      expect(data).toHaveProperty('userState');
      expect(data.userState).toHaveProperty('isInWatchlist');

      // Contextual recommendation carousels
      expect(data).toHaveProperty('sections');
      expect(Array.isArray(data.sections)).toBe(true);
    });

    it('GET /api/v1/movies/:movieId/similar - returns similar movies with scoring', async () => {
      const res = await request(app).get(`/api/v1/movies/${testMovieId}/similar?limit=15`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(res.body.data.some((m: any) => m.title === 'Interstellar Horizon' || m.id === secondMovieId)).toBe(true);
      expect(res.body.data[0]).toHaveProperty('recommendationReason');
    });

    it('GET /api/v1/movies/:movieId/trailers - returns trailer stream information', async () => {
      const res = await request(app).get(`/api/v1/movies/${testMovieId}/trailers`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(res.body.data[0].streamUrl).toBe('/api/v1/storage/asset/trailer-1');
      expect(res.body.data[0]).not.toHaveProperty('storage_key');
    });
  });

  describe('4. Search & Multi-Entity Discovery APIs', () => {
    it('GET /api/v1/search - performs multi-entity full-text search', async () => {
      const res = await request(app).get('/api/v1/search?q=Inception');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('movies');
      expect(res.body.data.movies.items.length).toBeGreaterThan(0);
      expect(res.body.data.movies.items[0].title).toContain('Inception');
    });

    it('GET /api/v1/search/suggestions - provides instant autocomplete terms', async () => {
      const res = await request(app).get('/api/v1/search/suggestions?q=Incep');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('suggestions');
      expect(res.body.data.suggestions.some((s: any) => s.text.includes('Inception'))).toBe(true);
    });

    it('GET /api/v1/search/filters - returns available metadata filters', async () => {
      const res = await request(app).get('/api/v1/search/filters');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('genres');
      expect(res.body.data).toHaveProperty('yearRange');
      expect(res.body.data).toHaveProperty('languages');
      expect(res.body.data).toHaveProperty('sortOptions');
    });
  });

  describe('5. Discovery Rails APIs', () => {
    it('GET /api/v1/discover/taxonomies - returns genres and categories taxonomy metadata', async () => {
      const res = await request(app).get('/api/v1/discover/taxonomies');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('genres');
      expect(res.body.data).toHaveProperty('categories');
      expect(Array.isArray(res.body.data.genres)).toBe(true);
      expect(Array.isArray(res.body.data.categories)).toBe(true);
    });

    it('GET /api/v1/discover - unified discovery endpoint with query param', async () => {
      const res = await request(app).get('/api/v1/discover?type=trending&page=1&limit=5');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('GET /api/v1/discover?genre=... - filters content by genre', async () => {
      const res = await request(app).get('/api/v1/discover?genre=sci-fi-test&page=1&limit=5');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.meta.activeFilter.genre.slug).toBe('sci-fi-test');
    });

    it('GET /api/v1/discover?category=... - filters content by category', async () => {
      const res = await request(app).get('/api/v1/discover?category=blockbusters&page=1&limit=5');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.meta.activeFilter.category.slug).toBe('blockbusters');
    });

    it('GET /api/v1/discover?genre=...&type=top-rated - combined filter & sort', async () => {
      const res = await request(app).get('/api/v1/discover?genre=sci-fi-test&type=top-rated&page=1&limit=5');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.meta.activeFilter.type).toBe('top-rated');
    });

    it('GET /api/v1/discover/trending - returns trending movies rail', async () => {
      const res = await request(app).get('/api/v1/discover/trending?page=1&limit=5');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('GET /api/v1/discover/popular - returns popular movies rail', async () => {
      const res = await request(app).get('/api/v1/discover/popular?page=1&limit=5');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('GET /api/v1/discover/latest - returns latest releases rail', async () => {
      const res = await request(app).get('/api/v1/discover/latest?page=1&limit=5');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('GET /api/v1/discover/top-rated - returns top-rated movies rail', async () => {
      const res = await request(app).get('/api/v1/discover/top-rated?page=1&limit=5');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('6. Genres & Categories APIs', () => {
    it('GET /api/v1/genres - returns list of genres with movie counts', async () => {
      const res = await request(app).get('/api/v1/genres');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.some((g: any) => g.slug === 'sci-fi-test')).toBe(true);
    });

    it('GET /api/v1/genres/:slug/movies - returns paginated movies in genre', async () => {
      const res = await request(app).get('/api/v1/genres/sci-fi-test/movies?page=1&limit=10');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('genre');
      expect(Array.isArray(res.body.data.items)).toBe(true);
      expect(res.body.data.items.length).toBeGreaterThan(0);
    });

    it('GET /api/v1/categories - returns list of categories', async () => {
      const res = await request(app).get('/api/v1/categories');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.some((c: any) => c.slug === 'blockbusters')).toBe(true);
    });

    it('GET /api/v1/categories/:slug/movies - returns paginated movies in category', async () => {
      const res = await request(app).get('/api/v1/categories/blockbusters/movies?page=1&limit=10');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('category');
      expect(Array.isArray(res.body.data.items)).toBe(true);
      expect(res.body.data.items.length).toBeGreaterThan(0);
    });
  });

  describe('7. People APIs (Cast & Director filmography)', () => {
    it('GET /api/v1/people/:personId - unified person details, acting and directing credits', async () => {
      const res = await request(app).get(`/api/v1/people/${testPersonId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('person');
      expect(res.body.data.person.name).toBe('Christopher Nolan Test');
      expect(Array.isArray(res.body.data.acting)).toBe(true);
      expect(Array.isArray(res.body.data.directing)).toBe(true);
    });

    it('GET /api/v1/people/:personId/movies - returns actor filmography', async () => {
      const res = await request(app).get(`/api/v1/people/${testPersonId}/movies`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('name');
      expect(Array.isArray(res.body.data.movies)).toBe(true);
      expect(res.body.data.movies.length).toBeGreaterThan(0);
    });

    it('GET /api/v1/people/:personId/directed-movies - returns director filmography', async () => {
      const res = await request(app).get(`/api/v1/people/${testPersonId}/directed-movies`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('director');
      expect(Array.isArray(res.body.data.movies)).toBe(true);
      expect(res.body.data.movies.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('8. User Watch Progress, Continue Watching, Watchlist & Watch History', () => {
    it('POST /api/v1/users/me/watch-progress - records watch progress (in progress)', async () => {
      const res = await request(app)
        .post('/api/v1/users/me/watch-progress')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          movieId: testMovieId,
          positionSeconds: 1200,
          durationSeconds: 8880,
          completed: false,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.movieId).toBe(testMovieId);
      expect(res.body.data.positionSeconds).toBe(1200);
      expect(res.body.data.completed).toBe(false);
    });

    it('GET /api/v1/users/me/continue-watching - displays in progress movie', async () => {
      const res = await request(app)
        .get('/api/v1/users/me/continue-watching')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      const found = res.body.data.find((m: any) => m.id === testMovieId);
      expect(found).toBeDefined();
      expect(found.isContinueWatching).toBe(true);
    });

    it('POST /api/v1/users/me/watch-progress - marks completed when position >= 90%', async () => {
      const res = await request(app)
        .post('/api/v1/users/me/watch-progress')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          movieId: testMovieId,
          positionSeconds: 8500,
          durationSeconds: 8880,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.completed).toBe(true);
    });

    it('GET /api/v1/users/me/continue-watching - completed movie is removed from rail', async () => {
      const res = await request(app)
        .get('/api/v1/users/me/continue-watching')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      const found = res.body.data.find((m: any) => m.id === testMovieId);
      expect(found).toBeUndefined();
    });

    it('POST /api/v1/users/me/watchlist/:movieId - adds movie to watchlist', async () => {
      const res = await request(app)
        .post(`/api/v1/users/me/watchlist/${testMovieId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.inWatchlist).toBe(true);
    });

    it('GET /api/v1/users/me/watchlist/:movieId - verifies watchlist status', async () => {
      const res = await request(app)
        .get(`/api/v1/users/me/watchlist/${testMovieId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.inWatchlist).toBe(true);
      expect(res.body.data.addedAt).not.toBeNull();
    });

    it('GET /api/v1/users/me/watchlist - lists user watchlist with sorting', async () => {
      const res = await request(app)
        .get('/api/v1/users/me/watchlist?sort=added_at_desc')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.some((m: any) => m.id === testMovieId)).toBe(true);
    });

    it('DELETE /api/v1/users/me/watchlist/:movieId - removes movie from watchlist', async () => {
      const res = await request(app)
        .delete(`/api/v1/users/me/watchlist/${testMovieId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.inWatchlist).toBe(false);
    });

    it('GET /api/v1/users/me/watch-history - lists user watch history with progress', async () => {
      const res = await request(app)
        .get('/api/v1/users/me/watch-history')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      const item = res.body.data.find((m: any) => m.id === testMovieId);
      expect(item).toBeDefined();
      expect(item.watchHistory).toBeDefined();
      expect(item.watchHistory.completed).toBe(true);
    });

    it('DELETE /api/v1/users/me/watch-history/:movieId - removes single item from history', async () => {
      const res = await request(app)
        .delete(`/api/v1/users/me/watch-history/${testMovieId}`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('DELETE /api/v1/users/me/watch-history - clears entire watch history', async () => {
      const res = await request(app)
        .delete('/api/v1/users/me/watch-history')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const checkRes = await request(app)
        .get('/api/v1/users/me/watch-history')
        .set('Authorization', `Bearer ${userToken}`);
      expect(checkRes.body.data.length).toBe(0);
    });
  });
});
