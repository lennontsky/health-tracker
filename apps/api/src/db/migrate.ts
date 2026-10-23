import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { sql } from 'drizzle-orm';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { closeDatabase, db } from './client.js';

const srcPath = fileURLToPath(new URL('../../drizzle', import.meta.url));
const distPath = fileURLToPath(new URL('../drizzle', import.meta.url));
export const migrationsFolder = fs.existsSync(srcPath) ? srcPath : distPath;

export async function runMigrations() {
  const lockId = 84729103;
  await db.execute(sql`SELECT pg_advisory_lock(${lockId})`);
  try {
    await migrate(db, { migrationsFolder });
    console.info('Database migrations applied successfully.');
  } finally {
    await db.execute(sql`SELECT pg_advisory_unlock(${lockId})`);
  }
}

const isDirectRun =
  process.argv[1] &&
  (fileURLToPath(import.meta.url) === process.argv[1] ||
    process.argv[1].endsWith('migrate.ts') ||
    process.argv[1].endsWith('migrate.js'));

if (isDirectRun) {
  try {
    await runMigrations();
  } finally {
    await closeDatabase();
  }
}
