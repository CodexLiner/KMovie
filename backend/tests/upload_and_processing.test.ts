import request from 'supertest';
import { createApp } from '../src/app';
import { Database } from '../src/database/pool';
import { StorageService } from '../src/modules/storage/storage.service';
import { VideoProcessService } from '../src/modules/processing/processing.service';

const app = createApp();

let adminToken: string;
let movieId: string;

beforeAll(async () => {
  StorageService.init();

  const loginRes = await request(app)
    .post('/api/v1/auth/admin/login')
    .send({
      email: 'superadmin@kmovie.com',
      password: 'SuperAdminSecret123!',
    });
  adminToken = loginRes.body.data.accessToken;

  // Create a clean test movie
  const movieRes = await Database.query(
    `INSERT INTO movies (title, original_title, overview, status) 
     VALUES ('Upload Test Film', 'Upload Test Film', 'Test Overview', 'DRAFT')
     RETURNING id`
  );
  movieId = movieRes.rows[0].id;
});

describe('3. Upload & Video Processing Pipeline Test Suite', () => {
  let uploadJobId: string;

  it('should initiate a chunked multipart upload session', async () => {
    const res = await request(app)
      .post('/api/v1/admin/uploads/initiate')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        movieId,
        fileName: 'test_master.mp4',
        fileSizeBytes: 2048,
        mimeType: 'video/mp4',
        totalParts: 2,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.uploadJobId).toBeDefined();
    expect(res.body.data.totalParts).toBe(2);

    uploadJobId = res.body.data.uploadJobId;
  });

  it('should upload chunk parts and update progress', async () => {
    // Upload Part 1
    const part1Buffer = Buffer.alloc(1024, 'A');
    const p1Res = await request(app)
      .put(`/api/v1/admin/uploads/${uploadJobId}/part/1`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('Content-Type', 'application/octet-stream')
      .send(part1Buffer);

    expect(p1Res.status).toBe(200);

    // Upload Part 2
    const part2Buffer = Buffer.alloc(1024, 'B');
    const p2Res = await request(app)
      .put(`/api/v1/admin/uploads/${uploadJobId}/part/2`)
      .set('Authorization', `Bearer ${adminToken}`)
      .set('Content-Type', 'application/octet-stream')
      .send(part2Buffer);

    expect(p2Res.status).toBe(200);

    // Verify Progress
    const progRes = await request(app)
      .get(`/api/v1/admin/uploads/${uploadJobId}/progress`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(progRes.status).toBe(200);
    expect(progRes.body.data.uploadedParts).toBe(2);
    expect(progRes.body.data.progressPercentage).toBe(100);
  });

  it('should complete upload, assemble master video, and transition to PROCESSING', async () => {
    const res = await request(app)
      .post(`/api/v1/admin/uploads/${uploadJobId}/complete`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});

    expect(res.status).toBe(202);
    expect(res.body.success).toBe(true);
    expect(res.body.data.processingJobId).toBeDefined();
    expect(res.body.data.status).toBe('PROCESSING');

    const processingJobId = res.body.data.processingJobId;

    // Wait briefly for background transcoding pipeline to complete execution
    await new Promise((r) => setTimeout(r, 1500));

    // Verify processing job completed
    const jobRes = await request(app)
      .get(`/api/v1/admin/processing/${processingJobId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(jobRes.status).toBe(200);
    expect(['COMPLETED', 'PROCESSING', 'QUEUED']).toContain(jobRes.body.data.status);

    // Ensure renditions exist in DB
    const renditionsRes = await Database.query(
      `SELECT vr.* FROM video_renditions vr 
       JOIN video_files vf ON vr.video_file_id = vf.id 
       WHERE vf.movie_id = $1`,
      [movieId]
    );
    expect(renditionsRes.rowCount).toBeGreaterThan(0);

    // Ensure audio tracks were registered in DB
    const audioRes = await Database.query(
      `SELECT * FROM audio_tracks WHERE movie_id = $1`,
      [movieId]
    );
    expect(audioRes.rowCount).toBeGreaterThan(0);
    expect(audioRes.rows[0].storage_key).toContain('audio_0/index.m3u8');
  });
});

