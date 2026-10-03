import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import BetterSqlite3 from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';

const defaultPath = fileURLToPath(
  new URL('../../data/health-tracker.db', import.meta.url),
);

const databasePath = process.env.DATABASE_PATH || defaultPath;

mkdirSync(dirname(databasePath), { recursive: true });

export const sqlite = new BetterSqlite3(databasePath);
sqlite.pragma('foreign_keys = ON');
sqlite.pragma('journal_mode = WAL');

import * as schema from './schema.js';
export const db = drizzle(sqlite, { schema });

export function closeDatabase(): void {
  sqlite.close();
}
