import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { fileURLToPath } from 'node:url';
import { closeDatabase, db } from './client.js';

const migrationsFolder = fileURLToPath(
  new URL('../../drizzle', import.meta.url),
);

try {
  migrate(db, { migrationsFolder });
  console.info('Database migrations applied successfully.');
} finally {
  closeDatabase();
}
