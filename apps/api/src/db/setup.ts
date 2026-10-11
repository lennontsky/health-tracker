import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { db, sqlite } from './client.js';
import { families, users, tags } from './schema.js';
import { seedConfig } from './seed.config.js';
import { DEFAULT_USER_ID } from '../middleware/tenant.js';

export function ensureDatabaseSetup(): void {
  // 1. Run migrations
  const srcPath = fileURLToPath(new URL('../../drizzle', import.meta.url));
  const distPath = fileURLToPath(new URL('../drizzle', import.meta.url));
  const migrationsFolder = fs.existsSync(srcPath) ? srcPath : distPath;
  migrate(db, { migrationsFolder });
  console.info('Database migrations applied successfully.');

  // 2. Ensure default tenant (Family and User)
  const now = new Date().toISOString();

  // Create default family if missing
  db.insert(families)
    .values({
      id: seedConfig.family.id,
      name: seedConfig.family.name,
      createdAt: now,
    })
    .onConflictDoNothing({ target: families.id })
    .run();

  // Find the default user configured
  const defaultUser = seedConfig.users.find(u => u.id === DEFAULT_USER_ID) 
    || seedConfig.users[0];

  // Create default user if missing
  db.insert(users)
    .values({
      id: defaultUser.id,
      familyId: seedConfig.family.id,
      name: defaultUser.name,
      role: defaultUser.role,
      createdAt: now,
    })
    .onConflictDoNothing({ target: users.id })
    .run();

  // 3. Ensure default system tags exist
  const defaultTags = [
    { id: '00000000-0000-4000-a000-000000000001', name: 'Saúde', color: '#10b981', isSystem: true },
    { id: '00000000-0000-4000-a000-000000000002', name: 'Pessoal', color: '#3b82f6', isSystem: true },
    { id: '00000000-0000-4000-a000-000000000003', name: 'Trabalho', color: '#8b5cf6', isSystem: true },
    { id: '00000000-0000-4000-a000-000000000004', name: 'Lazer', color: '#f59e0b', isSystem: false },
    { id: '00000000-0000-4000-a000-000000000005', name: 'Urgente', color: '#ef4444', isSystem: false },
    { id: '00000000-0000-4000-a000-000000000006', name: 'Exercício', color: '#f97316', isSystem: true },
  ];

  for (const tag of defaultTags) {
    db.insert(tags)
      .values({
        id: tag.id,
        userId: defaultUser.id,
        name: tag.name,
        color: tag.color,
        isSystem: tag.isSystem,
        createdAt: now,
      })
      .onConflictDoNothing({ target: tags.id })
      .run();
  }


  // 4. Migrate legacy non-UUID seeded IDs in SQLite
  try {
    sqlite.pragma('foreign_keys = OFF');
    const legacyUpdates = [
      { oldId: 'm0000000-0000-0000-0000-000000000001', newId: '00000000-0000-4000-b000-000000000001' },
      { oldId: 'm0000000-0000-0000-0000-000000000002', newId: '00000000-0000-4000-b000-000000000002' },
      { oldId: 'p0000000-0000-0000-0000-000000000001', newId: '00000000-0000-4000-c000-000000000001' },
      { oldId: 'p0000000-0000-0000-0000-000000000002', newId: '00000000-0000-4000-c000-000000000002' },
    ];
    for (const { oldId, newId } of legacyUpdates) {
      sqlite.prepare('UPDATE medications SET id = ? WHERE id = ?').run(newId, oldId);
      sqlite.prepare('UPDATE medications SET subject_id = ? WHERE subject_id = ?').run(newId, oldId);
      sqlite.prepare('UPDATE medication_logs SET medication_id = ? WHERE medication_id = ?').run(newId, oldId);
      sqlite.prepare('UPDATE medication_logs SET subject_id = ? WHERE subject_id = ?').run(newId, oldId);
      sqlite.prepare('UPDATE dependents SET id = ? WHERE id = ?').run(newId, oldId);
    }
    // Migrate NULL subject_ids to default admin user
    sqlite.prepare('UPDATE medications SET subject_id = ? WHERE subject_id IS NULL').run(DEFAULT_USER_ID);
    sqlite.prepare('UPDATE medication_logs SET subject_id = ? WHERE subject_id IS NULL').run(DEFAULT_USER_ID);
    sqlite.pragma('foreign_keys = ON');
  } catch (err) {
    console.warn('Could not auto-migrate legacy seed IDs:', err);
  }

  console.info('Default tenant checked/provisioned successfully.');
}
