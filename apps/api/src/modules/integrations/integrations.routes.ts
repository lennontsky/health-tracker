import { FastifyInstance } from 'fastify';
import { humanTrackConfigSchema, testHumanTrackSchema } from '@health-tracker/shared';
import {
  getHumanTrackConfig,
  saveHumanTrackConfig,
  testHumanTrackConnection,
} from './humantrack.service.js';

export async function integrationRoutes(app: FastifyInstance) {
  // Obter configurações ativas da integração HumanTrack
  app.get('/api/integrations/humantrack', async (req) => {
    const userId = req.user.id;
    return getHumanTrackConfig(userId);
  });

  // Salvar/atualizar configurações da integração HumanTrack
  app.put('/api/integrations/humantrack', async (req, reply) => {
    const userId = req.user.id;
    const parsed = humanTrackConfigSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: 'Bad Request',
        message: parsed.error.issues[0]?.message || 'Configuração inválida',
      });
    }
    const updated = await saveHumanTrackConfig(userId, parsed.data);
    return updated;
  });

  // Testar conectividade com a API externa do HumanTrack
  app.post('/api/integrations/humantrack/test', async (req, reply) => {
    const parsed = testHumanTrackSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: 'Bad Request',
        message: parsed.error.issues[0]?.message || 'Dados de teste inválidos',
      });
    }
    const result = await testHumanTrackConnection(parsed.data);
    if (!result.success) {
      return reply.code(502).send(result);
    }
    return result;
  });
}
