import { FastifyInstance } from 'fastify';
import type { HealthCheckResponse } from '@health-tracker/shared';

export async function healthRoutes(app: FastifyInstance) {
  const handler = async (): Promise<HealthCheckResponse> => {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
    };
  };

  const schema = {
    tags: ['health'],
    summary: 'Health check da API local',
    description: 'Retorna status 200 se a API estiver operando e acessível na rede local.',
    response: {
      200: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'ok' },
          timestamp: { type: 'string', format: 'date-time' },
          uptime: { type: 'number', example: 120 },
        },
        required: ['status', 'timestamp', 'uptime'],
      },
    },
  };

  app.get('/api/health', { schema }, handler);
  app.get('/api/ping', { schema }, handler);
  app.get('/health', { schema }, handler);
}
