import { db } from './client.js';
import { families, users, tags } from './schema.js';
import { seedConfig } from './seed.config.js';
import { DEFAULT_USER_ID } from '../middleware/tenant.js';
import { runMigrations } from './migrate.js';

export async function ensureDatabaseSetup(): Promise<void> {
  // 1. Run PostgreSQL migrations
  await runMigrations();

  // 2. Ensure default tenant (Family and User)
  const now = new Date().toISOString();

  // Create default family if missing
  await db
    .insert(families)
    .values({
      id: seedConfig.family.id,
      name: seedConfig.family.name,
      createdAt: now,
    })
    .onConflictDoNothing({ target: families.id });

  // Find the default user configured
  const defaultUser =
    seedConfig.users.find((u) => u.id === DEFAULT_USER_ID) ||
    seedConfig.users[0];

  // Create default user if missing
  await db
    .insert(users)
    .values({
      id: defaultUser.id,
      familyId: seedConfig.family.id,
      name: defaultUser.name,
      role: defaultUser.role,
      createdAt: now,
    })
    .onConflictDoNothing({ target: users.id });

  // 3. Ensure default system tags exist
  const defaultTags = [
    {
      id: '00000000-0000-4000-a000-000000000001',
      name: 'Saúde',
      color: '#10b981',
      emoji: '🩺',
      isSystem: true,
    },
    {
      id: '00000000-0000-4000-a000-000000000002',
      name: 'Pessoal',
      color: '#3b82f6',
      emoji: '👤',
      isSystem: true,
    },
    {
      id: '00000000-0000-4000-a000-000000000003',
      name: 'Trabalho',
      color: '#8b5cf6',
      emoji: '💼',
      isSystem: true,
    },
    {
      id: '00000000-0000-4000-a000-000000000004',
      name: 'Lazer',
      color: '#f59e0b',
      emoji: '✈️',
      isSystem: false,
    },
    {
      id: '00000000-0000-4000-a000-000000000005',
      name: 'Urgente',
      color: '#ef4444',
      emoji: '⚠️',
      isSystem: false,
    },
    {
      id: '00000000-0000-4000-a000-000000000006',
      name: 'Exercício',
      color: '#f97316',
      emoji: '🏃',
      isSystem: true,
    },
  ];

  for (const tag of defaultTags) {
    await db
      .insert(tags)
      .values({
        id: tag.id,
        userId: defaultUser.id,
        name: tag.name,
        color: tag.color,
        emoji: tag.emoji,
        isSystem: tag.isSystem,
        createdAt: now,
      })
      .onConflictDoNothing({ target: tags.id });
  }
}
