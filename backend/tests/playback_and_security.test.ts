import request from 'supertest';
import { createApp } from '../src/app';
import { Database } from '../src/database/pool';
import { StorageService } from '../src/modules/storage/storage.service';
import { PublishingService } from '../src/modules/publishing/publishing.service';
import { VideoProcessService } from '../src/modules/processing/processing.service';

const app = createApp();

let adminToken: string;
let userToken: string;
let testUserId: string;
let liveMovieId: string;

beforeAll(async () => {
  StorageService.init();

  // 1. Admin Login
  const adminLogin = await request(app)
    .post('/api/v1/auth/admin/login')
    .send({
      email: 'superadmin@kmovie.com',
      password: 'SuperAdminSecret123!',
    });
  adminToken = adminLogin.body.data.accessToken;

  // 2. User Login
  const userLogin = await request(app)
    .post('/api/v1/auth/user/login')
    .send({
      email: 'viewer@kmovie.com',
      password: 'ViewerSecret123!',
      deviceId: 'device-android-exoplayer',
      deviceName: 'Pixel Tablet',
      deviceType: 'ANDROID_MOBILE',
    });
  userToken = userLogin.body.data.accessToken;
  testUserId = userLogin.body.data.user.id;

  // Clean any previous playback sessions for clean concurrency testing
  await Database.query('DELETE FROM playback_sessions WHERE user_id = $1', [testUserId]);

  // 3. Create, Process, and Publish a Live Movie
  const mRes = await Database.query(
    `INSERT INTO movies (title, original_title, overview, status, is_premium)
     VALUES ('Playback Feature Film', 'Playback Feature Film', 'Test Plot', 'READY', FALSE)
     RETURNING id`
  );
  liveMovieId = mRes.rows[0].id;

  // Create Video File & Renditions
  const storageKey = `masters/test_${Date.now()}.mp4`;
  const vfRes = await Database.query(
    `INSERT INTO video_files 
      (movie_id, original_filename, storage_key, file_size_bytes, duration_seconds, width, height, video_codec, audio_codec, bitrate_kbps)
     VALUES ($1, 'master.mp4', $2, 1024, 120, 1920, 1080, 'h264', 'aac', 5000)
     RETURNING id`,
    [liveMovieId, storageKey]
  );
  const vfId = vfRes.rows[0].id;

  // Run pipeline to generate HLS segments & AES-128 keys on disk
  const procJob = await VideoProcessService.createProcessingJob(
    liveMovieId,
    null,
    vfId,
    storageKey
  );

  // Wait for transcode simulation to complete
  await new Promise((r) => setTimeout(r, 1500));

  // Publish to LIVE
  await PublishingService.publishNow(adminLogin.body.data.admin.id, liveMovieId, '127.0.0.1');
});

describe('4. Secure Playback & Delivery Test Suite', () => {
  let sessionToken: string;

  it('should initialize a secure playback session', async () => {
    const res = await request(app)
      .post('/api/v1/playback/session')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        movieId: liveMovieId,
        deviceId: 'device-android-exoplayer',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.sessionToken).toBeDefined();
    expect(res.body.data.streamUrl).toContain('/api/v1/playback/stream/');

    sessionToken = res.body.data.sessionToken;
  });

  it('should stream rewritten master playlist with session-bound URLs and multi-audio/subtitles', async () => {
    // Insert a test subtitle to test subtitle inclusion
    await Database.query(
      `INSERT INTO subtitles (movie_id, language_code, label, storage_key, is_default)
       VALUES ($1, 'en', 'English (Test)', 'subtitles/test_sub.vtt', true)
       ON CONFLICT DO NOTHING`,
      [liveMovieId]
    );

    const res = await request(app)
      .get(`/api/v1/playback/stream/${sessionToken}/master.m3u8`);

    expect(res.status).toBe(200);
    expect(res.header['content-type']).toContain('application/vnd.apple.mpegurl');
    expect(res.text).toContain('#EXTM3U');
    expect(res.text).toContain(`/api/v1/playback/stream/${sessionToken}/`);
    expect(res.text).toContain('#EXT-X-MEDIA:TYPE=AUDIO');
    expect(res.text).toContain('GROUP-ID="audio"');
    expect(res.text).toContain('#EXT-X-MEDIA:TYPE=SUBTITLES');
    expect(res.text).toContain('GROUP-ID="subs"');
    expect(res.text).toContain('AUDIO="audio"');
    expect(res.text).toContain('SUBTITLES="subs"');
  });

  it('should stream variant playlist with rewritten #EXT-X-KEY URI', async () => {
    const res = await request(app)
      .get(`/api/v1/playback/stream/${sessionToken}/1080p/index.m3u8`);

    expect(res.status).toBe(200);
    expect(res.text).toContain('#EXT-X-KEY:METHOD=AES-128');
    expect(res.text).toContain(`/api/v1/playback/keys/`);
    expect(res.text).toContain(`token=${sessionToken}`);
  });

  it('should securely deliver 16-byte raw AES-128 decryption key', async () => {
    // Extract key ID from DB
    const rendRes = await Database.query(
      `SELECT vr.key_id FROM video_renditions vr 
       JOIN video_files vf ON vr.video_file_id = vf.id 
       WHERE vf.movie_id = $1 LIMIT 1`,
      [liveMovieId]
    );
    const keyId = rendRes.rows[0].key_id;

    const res = await request(app)
      .get(`/api/v1/playback/keys/${keyId}?token=${sessionToken}`);

    expect(res.status).toBe(200);
    expect(res.header['content-type']).toContain('application/octet-stream');
    expect(res.header['cache-control']).toBe('no-store, private');
    expect(res.body.length).toBe(16); // 128 bits
  });

  it('should send playback heartbeat and synchronize continue watching', async () => {
    const res = await request(app)
      .post('/api/v1/playback/heartbeat')
      .send({
        sessionToken,
        currentPositionSeconds: 75,
        durationDeltaSeconds: 30,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Verify continue watching in DB
    const historyRes = await Database.query(
      `SELECT last_position_seconds FROM watch_history WHERE user_id = $1 AND movie_id = $2`,
      [testUserId, liveMovieId]
    );
    expect(historyRes.rows[0].last_position_seconds).toBe(75);
  });

  it('should enforce concurrent stream limits (max 2 active streams per user)', async () => {
    // Start stream 2 on device 2
    const s2Res = await request(app)
      .post('/api/v1/playback/session')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ movieId: liveMovieId, deviceId: 'device-second-phone' });
    expect(s2Res.status).toBe(200);

    // Start stream 3 on device 3 -> Should auto-revoke oldest or manage limit
    const s3Res = await request(app)
      .post('/api/v1/playback/session')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ movieId: liveMovieId, deviceId: 'device-third-tv' });
    expect(s3Res.status).toBe(200);

    // Verify first session was revoked to enforce max 2 concurrent streams
    const checkFirstSession = await Database.query(
      `SELECT status FROM playback_sessions WHERE session_token = $1`,
      [sessionToken]
    );
    expect(checkFirstSession.rows[0].status).toBe('REVOKED');

    // Attempting to stream with revoked session should return 403
    const revokedStreamRes = await request(app)
      .get(`/api/v1/playback/stream/${sessionToken}/master.m3u8`);
    expect(revokedStreamRes.status).toBe(403);
  });

  it('should block unauthenticated direct access to master video files via storage asset route', async () => {
    const res = await request(app)
      .get('/api/v1/storage/asset/masters/sample/master.mp4');

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});
