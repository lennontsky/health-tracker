import { FastifyInstance } from 'fastify';
import { db } from '../../db/client.js';
import { users, dependents } from '../../db/schema.js';
import { eq } from 'drizzle-orm';

export async function familyRoutes(app: FastifyInstance) {
  app.get('/api/family/members-and-dependents', async (request, reply) => {
    // Busca a família do usuário logado
    const currentUser = await db.select().from(users).where(eq(users.id, request.userId)).get();
    const userFamilyId = currentUser?.familyId || 'f0000000-0000-0000-0000-000000000000';
    
    const members = await db.select().from(users).where(eq(users.familyId, userFamilyId));
    const deps = await db.select().from(dependents).where(eq(dependents.familyId, userFamilyId));

    return {
      members,
      dependents: deps,
    };
  });
}
