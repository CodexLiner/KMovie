"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedDatabase = seedDatabase;
const pool_1 = require("./pool");
const crypto_1 = require("../core/crypto");
const logger_1 = require("../core/logger");
const enums_1 = require("../core/enums");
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