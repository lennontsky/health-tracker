import type { FastifyInstance } from 'fastify';
import { db } from '../../db/client.js';
import { users } from '../../db/schema.js';
import { eq } from 'drizzle-orm';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import { memberInputSchema, dependentInputSchema } from '@health-tracker/shared';
import { z } from 'zod';
import * as familyService from './family.service.js';

const paramsSchema = z.object({ id: z.string().uuid() });

export async function familyRoutes(app: FastifyInstance) {
  const getFamilyId = async (userId: string) => {
    const currentUser = await db.query.users.findFirst({
      where: eq(users.id, userId),
    });
    return currentUser?.familyId || 'f0000000-0000-0000-0000-000000000000';
  };

  app.get('/api/family/members-and-dependents', {
    schema: {
      tags: ['family'],
      summary: 'Listar membros e dependentes',
      description: 'Retorna a lista completa de membros adultos e dependentes (crianças ou pets) vinculados à família do usuário logado.',
    }
  }, async (request) => {
    const familyId = await getFamilyId(request.userId);
    return familyService.listMembersAndDependents(familyId);
  });

  // --- Members ---
  app.post(
    '/api/family/members',
    { 
      schema: { 
        tags: ['family'],
        summary: 'Criar um membro',
        description: 'Cria um novo membro adulto na família.',
        body: toJsonSchema(memberInputSchema),
      } 
    },
    async (request, reply) => {
      const familyId = await getFamilyId(request.userId);
      const parsed = memberInputSchema.safeParse(request.body);
      if (!parsed.success) return reply.code(400).send(parsed.error.flatten());
      return reply.code(201).send(await familyService.createMember(familyId, parsed.data));
    }
  );

  app.patch<{ Params: { id: string } }>(
    '/api/family/members/:id',
    { 
      schema: { 
        tags: ['family'],
        summary: 'Atualizar membro',
        description: 'Atualiza o nome ou papel de um membro da família.',
        body: toJsonSchema(memberInputSchema.partial()), 
        params: toJsonSchema(paramsSchema) 
      } 
    },
    async (request, reply) => {
      const familyId = await getFamilyId(request.userId);
      const parsedParams = paramsSchema.safeParse(request.params);
      const parsedBody = memberInputSchema.partial().safeParse(request.body);
      if (!parsedParams.success || !parsedBody.success) return reply.code(400).send();
      
      const updated = await familyService.updateMember(parsedParams.data.id, familyId, parsedBody.data);
      if (!updated) return reply.code(404).send({ error: 'Not found' });
      return updated;
    }
  );

  app.delete<{ Params: { id: string } }>(
    '/api/family/members/:id',
    { 
      schema: { 
        tags: ['family'],
        summary: 'Remover membro',
        description: 'Exclui um membro da família permanentemente.',
        params: toJsonSchema(paramsSchema) 
      } 
    },
    async (request, reply) => {
      const familyId = await getFamilyId(request.userId);
      const parsedParams = paramsSchema.safeParse(request.params);
      if (!parsedParams.success) return reply.code(400).send();
      
      const deleted = await familyService.deleteMember(parsedParams.data.id, familyId);
      if (!deleted) return reply.code(404).send({ error: 'Not found' });
      return reply.code(204).send();
    }
  );

  // --- Dependents ---
  app.post(
    '/api/family/dependents',
    { 
      schema: { 
        tags: ['family'],
        summary: 'Criar um dependente',
        description: 'Cria um novo dependente (criança ou pet) na família.',
        body: toJsonSchema(dependentInputSchema) 
      } 
    },
    async (request, reply) => {
      const familyId = await getFamilyId(request.userId);
      const parsed = dependentInputSchema.safeParse(request.body);
      if (!parsed.success) return reply.code(400).send(parsed.error.flatten());
      return reply.code(201).send(await familyService.createDependent(familyId, parsed.data));
    }
  );

  app.patch<{ Params: { id: string } }>(
    '/api/family/dependents/:id',
    { 
      schema: { 
        tags: ['family'],
        summary: 'Atualizar dependente',
        description: 'Atualiza as informações de um dependente (nome ou tipo).',
        body: toJsonSchema(dependentInputSchema.partial()), 
        params: toJsonSchema(paramsSchema) 
      } 
    },
    async (request, reply) => {
      const familyId = await getFamilyId(request.userId);
      const parsedParams = paramsSchema.safeParse(request.params);
      const parsedBody = dependentInputSchema.partial().safeParse(request.body);
      if (!parsedParams.success || !parsedBody.success) return reply.code(400).send();
      
      const updated = await familyService.updateDependent(parsedParams.data.id, familyId, parsedBody.data);
      if (!updated) return reply.code(404).send({ error: 'Not found' });
      return updated;
    }
  );

  app.delete<{ Params: { id: string } }>(
    '/api/family/dependents/:id',
    { 
      schema: { 
        tags: ['family'],
        summary: 'Remover dependente',
        description: 'Exclui um dependente da família permanentemente.',
        params: toJsonSchema(paramsSchema) 
      } 
    },
    async (request, reply) => {
      const familyId = await getFamilyId(request.userId);
      const parsedParams = paramsSchema.safeParse(request.params);
      if (!parsedParams.success) return reply.code(400).send();
      
      const deleted = await familyService.deleteDependent(parsedParams.data.id, familyId);
      if (!deleted) return reply.code(404).send({ error: 'Not found' });
      return reply.code(204).send();
    }
  );
}
