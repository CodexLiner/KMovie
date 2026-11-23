import { Database } from './pool';
import { CryptoUtil } from '../core/crypto';
import { logger } from '../core/logger';
import { AdminRole, UserStatus } from '../core/enums';

export async function seedDatabase() {
  logger.info('Starting database seeding...');

  // 1. Seed Super Admin
  const adminEmail = 'superadmin@kmovie.com';
  const existingAdmin = await Database.query('SELECT id FROM administrators WHERE email = $1', [adminEmail]);
  if (!existingAdmin.rowCount || existingAdmin.rowCount === 0) {
    const passHash = await CryptoUtil.hashPassword('SuperAdminSecret123!');
    await Database.query(
      `INSERT INTO administrators (email, password_hash, full_name, role, is_active)
       VALUES ($1, $2, $3, $4, TRUE)`,
      [adminEmail, passHash, 'Primary Super Administrator', AdminRole.SUPER_ADMIN]
    );
    logger.info(`Seeded Super Admin: ${adminEmail}`);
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
    await Database.query(
      `INSERT INTO genres (name, slug)
       VALUES ($1, $2)
       ON CONFLICT (slug) DO NOTHING`,
      [g.name, g.slug]
    );
  }
  logger.info(`Seeded ${defaultGenres.length} default genres.`);

  // 3. Seed Test Subscriber User
  const userEmail = 'viewer@kmovie.com';
  const existingUser = await Database.query('SELECT id FROM users WHERE email = $1', [userEmail]);
  if (!existingUser.rowCount || existingUser.rowCount === 0) {
    const userPassHash = await CryptoUtil.hashPassword('ViewerSecret123!');
    await Database.query(
      `INSERT INTO users (email, password_hash, full_name, is_premium, status)
       VALUES ($1, $2, $3, TRUE, $4)`,
      [userEmail, userPassHash, 'Premium Test Viewer', UserStatus.ACTIVE]
    );
    logger.info(`Seeded Test Viewer: ${userEmail}`);
  }

  logger.info('Database seeding completed.');
}

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
