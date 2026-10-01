import type { FastifyInstance } from 'fastify';

export const DEFAULT_USER_ID = '00000000-0000-0000-0000-000000000001';

declare module 'fastify' {
  interface FastifyRequest {
    userId: string;
  }
}

export function registerTenantMiddleware(app: FastifyInstance): void {
  app.decorateRequest('userId', '');
  app.addHook('onRequest', async (request) => {
    request.userId = DEFAULT_USER_ID;
  });
}
