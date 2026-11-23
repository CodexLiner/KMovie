import request from 'supertest';
import { createApp } from '../src/app';
import { Database } from '../src/database/pool';
import { runMigrations } from '../src/database/migrate';
import { seedDatabase } from '../src/database/seed';

const app = createApp();

let adminToken: string;
let userToken: string;
let testMovieId: string;

beforeAll(async () => {
  await runMigrations();
  await seedDatabase();

  const adminLogin = await request(app)
    .post('/api/v1/auth/admin/login')
    .send({
      email: 'superadmin@kmovie.com',
      password: 'SuperAdminSecret123!',
    });
  adminToken = adminLogin.body.data.accessToken;

  const userLogin = await request(app)
    .post('/api/v1/auth/user/login')
    .send({
      email: 'viewer@kmovie.com',
      password: 'ViewerSecret123!',
      deviceId: 'analytics-device-01',
      deviceName: 'Pixel 8',
      deviceType: 'ANDROID_MOBILE',
    });
  userToken = userLogin.body.data.accessToken;

  const mRes = await Database.query(
    `INSERT INTO movies (title, original_title, overview, status, release_date)
     VALUES ('Curated Blockbuster', 'Curated Blockbuster', 'Test Story', 'LIVE', '2026-01-01')
     RETURNING id`
  );
  testMovieId = mRes.rows[0].id;
});

describe('5. Analytics, Collections & User Features Test Suite', () => {
  it('should create a curated collection and add movies', async () => {
    const colRes = await request(app)
      .post('/api/v1/collections/admin')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Sci-Fi Classics',
        slug: 'sci-fi-classics',
        description: 'Greatest space odysseys',
        isFeatured: true,
      });

    expect(colRes.status).toBe(201);
    const colId = colRes.body.data.id;

    // Add movie to collection
    const addRes = await request(app)
      .post(`/api/v1/collections/admin/${colId}/movies`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ movieId: testMovieId, sortOrder: 1 });

    expect(addRes.status).toBe(200);

    // Fetch collection via public endpoint
    const pubRes = await request(app).get('/api/v1/collections/public/sci-fi-classics');
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.movies.length).toBeGreaterThan(0);
    expect(pubRes.body.data.movies.some((m: any) => m.id === testMovieId)).toBe(true);
  });

  it('should fetch public dynamic rails (trending & latest releases)', async () => {
    const trendingRes = await request(app).get('/api/v1/collections/public/trending');
    expect(trendingRes.status).toBe(200);
    expect(Array.isArray(trendingRes.body.data)).toBe(true);

    const latestRes = await request(app).get('/api/v1/collections/public/latest');
    expect(latestRes.status).toBe(200);
    expect(Array.isArray(latestRes.body.data)).toBe(true);
  });

  it('should manage user watchlist (add & remove)', async () => {
    // Add to watchlist
    const addRes = await request(app)
      .post(`/api/v1/user/watchlist/${testMovieId}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(addRes.status).toBe(200);

    // Verify in watchlist
    const listRes = await request(app)
      .get('/api/v1/user/watchlist')
      .set('Authorization', `Bearer ${userToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.some((m: any) => m.movie_id === testMovieId)).toBe(true);

    // Remove from watchlist
    const delRes = await request(app)
      .delete(`/api/v1/user/watchlist/${testMovieId}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(delRes.status).toBe(200);
  });

  it('should return platform analytics overview for administrators', async () => {
    const res = await request(app)
      .get('/api/v1/admin/analytics/overview')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.users).toBeDefined();
    expect(res.body.data.movies).toBeDefined();
    expect(res.body.data.playback).toBeDefined();
    expect(res.body.data.storage).toBeDefined();
  });
});
