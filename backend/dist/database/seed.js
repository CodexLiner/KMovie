"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedDatabase = seedDatabase;
const pool_1 = require("./pool");
const crypto_1 = require("../core/crypto");
const logger_1 = require("../core/logger");
const enums_1 = require("../core/enums");
const processing_service_1 = require("../modules/processing/processing.service");
async function seedDatabase() {
    logger_1.logger.info('Starting database seeding...');
    // 1. Seed Super Admin
    const adminEmail = 'superadmin@kmovie.com';
    const existingAdmin = await pool_1.Database.query('SELECT id FROM administrators WHERE email = $1', [adminEmail]);
    if (!existingAdmin.rowCount || existingAdmin.rowCount === 0) {
        const passHash = await crypto_1.CryptoUtil.hashPassword('SuperAdminSecret123!');
        await pool_1.Database.query(`INSERT INTO administrators (email, password_hash, full_name, role, is_active)
       VALUES ($1, $2, $3, $4, TRUE)`, [adminEmail, passHash, 'Primary Super Administrator', enums_1.AdminRole.SUPER_ADMIN]);
        logger_1.logger.info(`Seeded Super Admin: ${adminEmail}`);
    }
    // 2. Seed Default Genres
    const defaultGenres = [
        { name: 'Action', slug: 'action' },
        { name: 'Adventure', slug: 'adventure' },
        { name: 'Animation', slug: 'animation' },
        { name: 'Comedy', slug: 'comedy' },
        { name: 'Crime', slug: 'crime' },
        { name: 'Documentary', slug: 'documentary' },
        { name: 'Drama', slug: 'drama' },
        { name: 'Family', slug: 'family' },
        { name: 'Fantasy', slug: 'fantasy' },
        { name: 'History', slug: 'history' },
        { name: 'Horror', slug: 'horror' },
        { name: 'Music', slug: 'music' },
        { name: 'Mystery', slug: 'mystery' },
        { name: 'Romance', slug: 'romance' },
        { name: 'Science Fiction', slug: 'sci-fi' },
        { name: 'Thriller', slug: 'thriller' },
        { name: 'War', slug: 'war' },
        { name: 'Western', slug: 'western' },
    ];
    for (const g of defaultGenres) {
        await pool_1.Database.query(`INSERT INTO genres (name, slug)
       VALUES ($1, $2)
       ON CONFLICT (slug) DO NOTHING`, [g.name, g.slug]);
    }
    logger_1.logger.info(`Seeded ${defaultGenres.length} default genres.`);
    // 3. Seed Test Subscriber User
    const userEmail = 'viewer@kmovie.com';
    const existingUser = await pool_1.Database.query('SELECT id FROM users WHERE email = $1', [userEmail]);
    if (!existingUser.rowCount || existingUser.rowCount === 0) {
        const userPassHash = await crypto_1.CryptoUtil.hashPassword('ViewerSecret123!');
        await pool_1.Database.query(`INSERT INTO users (email, password_hash, full_name, is_premium, status)
       VALUES ($1, $2, $3, TRUE, $4)`, [userEmail, userPassHash, 'Premium Test Viewer', enums_1.UserStatus.ACTIVE]);
        logger_1.logger.info(`Seeded Test Viewer: ${userEmail}`);
    }
    // 4. Seed 1 Live Demo Movie with Ready Encrypted HLS Renditions
    const existingMovie = await pool_1.Database.query(`SELECT id FROM movies WHERE status = $1 LIMIT 1`, [enums_1.MovieStatus.LIVE]);
    if (!existingMovie.rowCount || existingMovie.rowCount === 0) {
        const movieRes = await pool_1.Database.query(`INSERT INTO movies 
        (title, original_title, overview, release_date, runtime_minutes, original_language, age_rating, director, is_featured, is_premium, status, published_at)
       VALUES 
        ('Cosmic Odyssey: The Quantum Rift', 'Cosmic Odyssey', 'A team of explorers travel through a newly discovered quantum rift in deep space to save humanity from temporal collapse.', '2026-06-15', 142, 'en', 'PG-13', 'Christopher Nolan', TRUE, FALSE, $1, CURRENT_TIMESTAMP)
       RETURNING id`, [enums_1.MovieStatus.LIVE]);
        const demoMovieId = movieRes.rows[0].id;
        // Attach Sci-Fi Genre
        const sciFiGenre = await pool_1.Database.query(`SELECT id FROM genres WHERE slug = 'sci-fi' LIMIT 1`);
        if (sciFiGenre.rowCount && sciFiGenre.rowCount > 0) {
            await pool_1.Database.query(`INSERT INTO movie_genres (movie_id, genre_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [demoMovieId, sciFiGenre.rows[0].id]);
        }
        // Video File record
        const storageKey = `masters/${demoMovieId}/master.mp4`;
        const vfRes = await pool_1.Database.query(`INSERT INTO video_files 
        (movie_id, original_filename, storage_key, file_size_bytes, duration_seconds, width, height, video_codec, audio_codec, bitrate_kbps)
       VALUES ($1, 'cosmic_odyssey_1080p.mp4', $2, 524288000, 8520, 1920, 1080, 'h264', 'aac', 5000)
       RETURNING id`, [demoMovieId, storageKey]);
        const vfId = vfRes.rows[0].id;
        // Run transcoding worker pipeline to generate multi-bitrate HLS & AES-128 keys
        await processing_service_1.VideoProcessService.createProcessingJob(demoMovieId, null, vfId, storageKey);
        // Ensure status stays LIVE
        await pool_1.Database.query(`UPDATE movies SET status = $1 WHERE id = $2`, [enums_1.MovieStatus.LIVE, demoMovieId]);
        logger_1.logger.info(`Seeded Live Demo Movie: 'Cosmic Odyssey' (${demoMovieId}) with multi-bitrate HLS streams.`);
    }
    logger_1.logger.info('Database seeding completed.');
}
if (require.main === module) {
    seedDatabase()
        .then(() => process.exit(0))
        .catch((err) => {
        console.error(err);
        process.exit(1);
    });
}
//# sourceMappingURL=seed.js.map