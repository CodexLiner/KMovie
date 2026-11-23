import request from 'supertest';
import { createApp } from '../src/app';
import { Database } from '../src/database/pool';
import { runMigrations } from '../src/database/migrate';
import { seedDatabase } from '../src/database/seed';

const app = createApp();

let adminToken: string;

beforeAll(async () => {
  await runMigrations();
  await seedDatabase();

  const loginRes = await request(app)
    .post('/api/v1/auth/admin/login')
    .send({
      email: 'superadmin@kmovie.com',
      password: 'SuperAdminSecret123!',
    });
  adminToken = loginRes.body.data.accessToken;
});

describe('2. TMDB & Movie Management Test Suite', () => {
  let importedMovieId: string;

  it('should search TMDB catalog', async () => {
    const res = await request(app)
      .get('/api/v1/admin/tmdb/search?query=Inception')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data[0].tmdbId).toBeDefined();
  }, 15000);

  it('should safely reject SQL injection in sortBy parameter and fallback to created_at', async () => {
    const res = await request(app)
      .get('/api/v1/movies/public/catalog?sortBy=non_existent_column;--')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('should import movie from TMDB without duplicate error', async () => {
    const tmdbId = 27205; // Inception
    // Delete if existing from previous runs
    await Database.query(`DELETE FROM movies WHERE external_id = $1`, [tmdbId]);

    const res = await request(app)
      .post('/api/v1/admin/tmdb/import')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ tmdbId });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.movieId).toBeDefined();
    expect(res.body.data.title).toBe('Inception');
    expect(res.body.data.status).toBe('DRAFT');
    expect(res.body.data.genres.length).toBeGreaterThan(0);
    importedMovieId = res.body.data.movieId;
  });

  it('should handle partial movie update without node-postgres parameter crash', async () => {
    // Update only title, leaving all other optional fields undefined
    const res = await request(app)
      .put(`/api/v1/movies/admin/${importedMovieId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Inception - Remastered Edition' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe('Inception - Remastered Edition');
  });

  it('should prevent duplicate movie imports for the same TMDB ID', async () => {
    const res = await request(app)
      .post('/api/v1/admin/tmdb/import')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ tmdbId: 27205 });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('RESOURCE_CONFLICT');
  });

  it('should create manual movie entry', async () => {
    const res = await request(app)
      .post('/api/v1/movies/admin')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Solar Eclipse',
        originalTitle: 'Solar Eclipse',
        overview: 'An expedition to solar flares.',
        releaseDate: '2026-08-15',
        runtimeMinutes: 110,
        ageRating: 'PG-13',
        director: 'Alex Rivera',
        isPremium: false,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.title).toBe('Solar Eclipse');
    expect(res.body.data.status).toBe('DRAFT');
  });

  it('should block publishing a movie in DRAFT status', async () => {
    const res = await request(app)
      .post(`/api/v1/admin/movies/${importedMovieId}/publish`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('UNPROCESSABLE_ENTITY');
  });
});

