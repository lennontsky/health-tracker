import { restoreBackupInputSchema } from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import { exportBackup, restoreBackup } from './backup.service.js';

export const backupRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/backup',
    {
      schema: {
        tags: ['backup'],
        summary: 'Exportar backup completo do banco de dados em formato JSON',
      },
    },
    async (_request, reply) => {
      const backup = await exportBackup();
      reply.header('Content-Type', 'application/json; charset=utf-8');
      reply.header(
        'Content-Disposition',
        `attachment; filename="health-tracker-backup-${new Date().toISOString().split('T')[0]}.json"`,
      );
      return backup;
    },
  );

  app.post(
    '/api/backup/restore',
    {
      bodyLimit: 50 * 1024 * 1024, // 50MB
      schema: {
        tags: ['backup'],
        summary: 'Restaurar dados a partir de um backup JSON',
        body: toJsonSchema(restoreBackupInputSchema),
      },
    },
    async (request, reply) => {
      const rawBody = request.body as any;

      // Suporta tanto { mode: 'replace', backup: { ... } } quanto envio direto do JSON de backup
      let normalizedPayload = rawBody;
      if (rawBody && !rawBody.backup && (rawBody.version !== undefined || rawBody.data !== undefined)) {
        const { mode = 'replace', ...backupData } = rawBody;
        normalizedPayload = {
          mode,
          backup: backupData,
        };
      }

      const parsed = restoreBackupInputSchema.safeParse(normalizedPayload);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid backup payload',
          details: parsed.error.flatten(),
        });
      }

      const result = await restoreBackup(parsed.data);
      return reply.code(200).send(result);
    },
  );
};
