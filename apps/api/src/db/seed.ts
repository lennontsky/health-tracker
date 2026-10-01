import { closeDatabase, db } from './client.js';
import { users } from './schema.js';

const defaultUserId = '00000000-0000-0000-0000-000000000001';

try {
  db.insert(users)
    .values({
      id: defaultUserId,
      name: 'Local User',
      createdAt: new Date().toISOString(),
    })
    .onConflictDoNothing({ target: users.id })
    .run();

  console.info(`Default user ${defaultUserId} is ready.`);
} finally {
  closeDatabase();
}
