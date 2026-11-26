import request from 'supertest';
import { OAuth2Client } from 'google-auth-library';
import { createApp } from '../src/app';
import { Database } from '../src/database/pool';
import { runMigrations } from '../src/database/migrate';
import { seedDatabase } from '../src/database/seed';

const app = createApp();

beforeAll(async () => {
  await runMigrations();
  await seedDatabase();
});

afterAll(async () => {
  await Database.query(`DELETE FROM users WHERE email LIKE '%testuser%'`);
});

describe('1. Authentication & RBAC Test Suite', () => {
  let adminToken: string;
  let userToken: string;
  let refreshToken: string;
  let createdUserId: string;

  it('should successfully log in as Super Admin', async () => {
    const res = await request(app)
      .post('/api/v1/auth/admin/login')
      .send({
        email: 'superadmin@kmovie.com',
        password: 'SuperAdminSecret123!',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.admin.role).toBe('SUPER_ADMIN');
    adminToken = res.body.data.accessToken;
  });

  it('should reject invalid admin credentials with 401', async () => {
    const res = await request(app)
      .post('/api/v1/auth/admin/login')
      .send({
        email: 'superadmin@kmovie.com',
        password: 'WrongPassword!',
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('should register a new subscriber user', async () => {
    const email = `testuser_${Date.now()}@kmovie.com`;
    const res = await request(app)
      .post('/api/v1/auth/user/register')
      .send({
        email,
        password: 'UserPass12345!',
        fullName: 'Test Subscriber',
        deviceId: 'device-test-001',
        deviceName: 'Pixel 8',
        deviceType: 'ANDROID_MOBILE',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(email);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.refreshToken).toBeDefined();

    userToken = res.body.data.accessToken;
    refreshToken = res.body.data.refreshToken;
    createdUserId = res.body.data.user.id;
  });

  it('should prevent duplicate user registration', async () => {
    const email = 'viewer@kmovie.com'; // Already seeded
    const res = await request(app)
      .post('/api/v1/auth/user/register')
      .send({
        email,
        password: 'UserPass12345!',
        deviceId: 'device-test-dup',
        deviceName: 'Pixel 8',
        deviceType: 'ANDROID_MOBILE',
      });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('RESOURCE_CONFLICT');
  });

  it('should refresh access token using valid refresh token', async () => {
    const res = await request(app)
      .post('/api/v1/auth/token/refresh')
      .send({
        refreshToken,
        deviceId: 'device-test-001',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.refreshToken).toBeDefined();
  });

  it('should suspend user and verify immediate access revocation', async () => {
    // Admin suspends user
    const suspendRes = await request(app)
      .patch(`/api/v1/auth/admin/users/${createdUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'SUSPENDED', reason: 'TOS violation' });

    expect(suspendRes.status).toBe(200);
    expect(suspendRes.body.data.status).toBe('SUSPENDED');

    // Attempting login with suspended account should return 403
    const userRes = await Database.query(`SELECT email FROM users WHERE id = $1`, [createdUserId]);
    const loginRes = await request(app)
      .post('/api/v1/auth/user/login')
      .send({
        email: userRes.rows[0].email,
        password: 'UserPass12345!',
        deviceId: 'device-test-001',
        deviceName: 'Pixel 8',
        deviceType: 'ANDROID_MOBILE',
      });

    expect(loginRes.status).toBe(403);
    expect(loginRes.body.error.code).toBe('FORBIDDEN');
  });

  it('should query admin audit logs', async () => {
    const res = await request(app)
      .get('/api/v1/auth/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('should revoke admin refresh token on logout', async () => {
    // 1. Admin login to get a fresh pair
    const loginRes = await request(app)
      .post('/api/v1/auth/admin/login')
      .send({
        email: 'superadmin@kmovie.com',
        password: 'SuperAdminSecret123!',
      });
    const { accessToken, refreshToken: adminRefresh } = loginRes.body.data;

    // 2. Admin logs out
    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(logoutRes.status).toBe(200);

    // 3. Trying to refresh with that admin refresh token should fail with 401
    const refreshRes = await request(app)
      .post('/api/v1/auth/token/refresh')
      .send({
        refreshToken: adminRefresh,
        deviceId: 'admin-portal',
      });
    expect(refreshRes.status).toBe(401);
  });

  it('should sign in or register a user with a valid Google ID token', async () => {
    const googleEmail = `testuser_google_${Date.now()}@kmovie.com`;
    const verifySpy = jest
      .spyOn(OAuth2Client.prototype, 'verifyIdToken' as any)
      .mockImplementation(async () => ({
        getPayload: () => ({
          sub: `google-sub-${Date.now()}`,
          email: googleEmail,
          email_verified: true,
          name: 'Google Test User',
          picture: 'https://example.com/avatar.png',
        }),
      }));

    try {
      const res = await request(app)
        .post('/api/v1/auth/user/google')
        .send({
          idToken: 'mock-valid-google-id-token-12345',
          deviceId: 'device-google-001',
          deviceName: 'Pixel 9',
          deviceType: 'ANDROID_MOBILE',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe(googleEmail);
      expect(res.body.data.user.fullName).toBe('Google Test User');
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
    } finally {
      verifySpy.mockRestore();
    }
  });

  it('should reject an invalid Google ID token with 401', async () => {
    const verifySpy = jest
      .spyOn(OAuth2Client.prototype, 'verifyIdToken' as any)
      .mockImplementation(async () => {
        throw new Error('Invalid token');
      });

    try {
      const res = await request(app)
        .post('/api/v1/auth/user/google')
        .send({
          idToken: 'invalid-google-id-token-12345',
          deviceId: 'device-google-002',
          deviceName: 'Pixel 9',
          deviceType: 'ANDROID_MOBILE',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    } finally {
      verifySpy.mockRestore();
    }
  });
});

