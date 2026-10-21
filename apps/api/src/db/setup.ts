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
    { id: '00000000-0000-4000-a000-000000000001', name: 'Saúde', color: '#10b981', emoji: '🩺', isSystem: true },
    { id: '00000000-0000-4000-a000-000000000002', name: 'Pessoal', color: '#3b82f6', emoji: '👤', isSystem: true },
    { id: '00000000-0000-4000-a000-000000000003', name: 'Trabalho', color: '#8b5cf6', emoji: '💼', isSystem: true },
    { id: '00000000-0000-4000-a000-000000000004', name: 'Lazer', color: '#f59e0b', emoji: '✈️', isSystem: false },
    { id: '00000000-0000-4000-a000-000000000005', name: 'Urgente', color: '#ef4444', emoji: '⚠️', isSystem: false },
    { id: '00000000-0000-4000-a000-000000000006', name: 'Exercício', color: '#f97316', emoji: '🏃', isSystem: true },
  ];

  for (const tag of defaultTags) {
    db.insert(tags)
      .values({
        id: tag.id,
        userId: defaultUser.id,
        name: tag.name,
        color: tag.color,
        emoji: tag.emoji,
        isSystem: tag.isSystem,
        createdAt: now,
      })
      .onConflictDoNothing({ target: tags.id })
      .run();

    sqlite.prepare('UPDATE tags SET emoji = ? WHERE id = ? AND emoji IS NULL').run(tag.emoji, tag.id);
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
    const legacyTagUpdates = [
      { oldId: 't0000000-0000-0000-0000-000000000001', newId: '00000000-0000-4000-a000-000000000001' },
      { oldId: 't0000000-0000-0000-0000-000000000002', newId: '00000000-0000-4000-a000-000000000002' },
      { oldId: 't0000000-0000-0000-0000-000000000003', newId: '00000000-0000-4000-a000-000000000003' },
      { oldId: 't0000000-0000-0000-0000-000000000004', newId: '00000000-0000-4000-a000-000000000004' },
      { oldId: 't0000000-0000-0000-0000-000000000005', newId: '00000000-0000-4000-a000-000000000005' },
    ];
    for (const { oldId, newId } of legacyTagUpdates) {
      sqlite.prepare('UPDATE events SET tag_id = ? WHERE tag_id = ?').run(newId, oldId);
      sqlite.prepare('UPDATE appointments SET tag_id = ? WHERE tag_id = ?').run(newId, oldId);
      sqlite.prepare('DELETE FROM tags WHERE id = ?').run(oldId);
    }

    // Deduplicate tags by (user_id, lower(trim(name))), keeping system/canonical tags first
    const allTags = sqlite
      .prepare(
        `SELECT id, user_id, name
         FROM tags
         ORDER BY is_system DESC,
                  CASE WHEN id LIKE '00000000-0000-4000-a000-%' THEN 0 ELSE 1 END ASC,
                  created_at ASC`,
      )
      .all() as Array<{ id: string; user_id: string; name: string }>;

    const canonicalTagByUserAndName = new Map<string, string>();
    for (const row of allTags) {
      const key = `${row.user_id}::${row.name.trim().toLowerCase()}`;
      const canonicalId = canonicalTagByUserAndName.get(key);
      if (!canonicalId) {
        canonicalTagByUserAndName.set(key, row.id);
      } else if (canonicalId !== row.id) {
        sqlite.prepare('UPDATE events SET tag_id = ? WHERE tag_id = ?').run(canonicalId, row.id);
        sqlite.prepare('UPDATE appointments SET tag_id = ? WHERE tag_id = ?').run(canonicalId, row.id);
        sqlite.prepare('DELETE FROM tags WHERE id = ?').run(row.id);
      }
    }

    // Migrate NULL subject_ids to default admin user
    sqlite.prepare('UPDATE medications SET subject_id = ? WHERE subject_id IS NULL').run(DEFAULT_USER_ID);
    sqlite.prepare('UPDATE medication_logs SET subject_id = ? WHERE subject_id IS NULL').run(DEFAULT_USER_ID);

    // Ensure lists table has required columns if missed in legacy migrations
    try {
      const listCols = sqlite.pragma('table_info(lists)') as Array<{ name: string }>;
      const listColNames = listCols.map((c) => c.name);
      if (!listColNames.includes('subject_id')) {
        sqlite.prepare('ALTER TABLE lists ADD COLUMN subject_id TEXT').run();
        sqlite.prepare('CREATE INDEX IF NOT EXISTS lists_subject_id_idx ON lists (subject_id)').run();
      }
      if (!listColNames.includes('event_id')) {
        sqlite.prepare('ALTER TABLE lists ADD COLUMN event_id TEXT REFERENCES events(id) ON DELETE SET NULL').run();
        sqlite.prepare('CREATE INDEX IF NOT EXISTS lists_event_id_idx ON lists (event_id)').run();
      }
    } catch (e) {
      console.warn('Could not ensure lists columns in setup:', e);
    }

    // Ensure appointments table has required recurrence columns if missed in legacy migrations
    try {
      const apptCols = sqlite.pragma('table_info(appointments)') as Array<{ name: string }>;
      const apptColNames = apptCols.map((c) => c.name);
      if (!apptColNames.includes('recurrence_rule')) {
        sqlite.prepare('ALTER TABLE appointments ADD COLUMN recurrence_rule TEXT').run();
      }
      if (!apptColNames.includes('is_recurring')) {
        sqlite.prepare('ALTER TABLE appointments ADD COLUMN is_recurring INTEGER NOT NULL DEFAULT 0').run();
      }
      if (!apptColNames.includes('recurring_appointment_id')) {
        sqlite.prepare('ALTER TABLE appointments ADD COLUMN recurring_appointment_id TEXT').run();
        sqlite.prepare('CREATE INDEX IF NOT EXISTS appointments_recurring_appointment_id_idx ON appointments (recurring_appointment_id)').run();
      }
    } catch (e) {
      console.warn('Could not ensure appointments recurrence columns in setup:', e);
    }

    sqlite.pragma('foreign_keys = ON');
  } catch (err) {
    console.warn('Could not auto-migrate legacy seed IDs:', err);
  }

  console.info('Default tenant checked/provisioned successfully.');
}
