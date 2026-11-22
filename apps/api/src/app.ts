import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import Fastify from 'fastify';
import { fileURLToPath } from 'node:url';
import { registerTenantMiddleware } from './middleware/tenant.js';
import { moodRoutes } from './modules/mood/mood.routes.js';
import { medicationRoutes } from './modules/medications/medications.routes.js';
import { symptomRoutes } from './modules/symptoms/symptoms.routes.js';
import { sleepRoutes } from './modules/sleep/sleep.routes.js';
import { mealRoutes } from './modules/meals/meals.routes.js';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes.js';
import { appointmentRoutes } from './modules/appointments/appointments.routes.js';
import { activityRoutes } from './modules/activities/activities.routes.js';
import { substanceRoutes } from './modules/substances/substances.routes.js';
import { dailySummaryRoutes } from './modules/daily-summary/daily-summary.routes.js';
import { familyRoutes } from './modules/family/family.route.js';
import { tagRoutes } from './modules/tags/tags.routes.js';
import { eventRoutes } from './modules/events/events.routes.js';
import { calendarRoutes } from './modules/calendar/calendar.routes.js';
import { listRoutes } from './modules/lists/lists.routes.js';
import { integrationRoutes } from './modules/integrations/integrations.routes.js';
import { financeRoutes } from './modules/finance/finance.routes.js';
import { backupRoutes } from './modules/backup/backup.routes.js';
import { biometricRoutes } from './modules/biometrics/biometrics.routes.js';
import { recipeRoutes } from './modules/recipes/recipes.routes.js';
import { healthRoutes } from './modules/health/health.routes.js';
import { routineRoutes } from './modules/routine/routine.routes.js';
import { habitRoutes } from './modules/habits/habits.routes.js';
import { cycleRoutes } from './modules/cycle/cycle.routes.js';
import { mealPlansRoutes } from './modules/meal-plans/meal-plans.routes.js';
import { userPreferencesRoutes } from './modules/user-preferences/user-preferences.routes.js';
import { plantRoutes } from './modules/plants/plants.routes.js';

import { getUploadsDir, ensureUploadsDir } from './lib/uploads.js';
import { ensureDatabaseSetup } from './db/setup.js';
import { closeDatabase } from './db/client.js';

export async function buildServer() {
  await Promise.all([
    ensureUploadsDir('meals'),
    ensureUploadsDir('appointments'),
    ensureUploadsDir('avatars'),
    ensureUploadsDir('events'),
    ensureUploadsDir('plants'),
  ]);

  await ensureDatabaseSetup();

  const app = Fastify({ logger: true });

  registerTenantMiddleware(app);

  app.addHook('onClose', async () => {
    await closeDatabase();
  });

  app.setErrorHandler((error, _request, reply) => {
    const errObj = error as any;

    if (errObj.code === '22P02') {
      return reply.code(404).send({
        error: 'Not Found',
        message: 'Registro nÃ£o encontrado ou identificador invÃ¡lido.',
      });
    }

    if (errObj.code === '23505') {
      return reply.code(409).send({
        error: 'Conflict',
        message: 'Registro jÃ¡ existente ou conflito de dados.',
      });
    }
    const isFkError =
      errObj.code === 'SQLITE_CONSTRAINT_FOREIGNKEY' ||
      errObj.code === 'SQLITE_CONSTRAINT' ||
      errObj.code === '23503' ||
      (typeof errObj.message === 'string' && errObj.message.includes('FOREIGN KEY constraint failed')) ||
      (errObj.cause && typeof errObj.cause.message === 'string' && errObj.cause.message.includes('FOREIGN KEY constraint failed'));

    if (isFkError) {
      return reply.code(400).send({
        error: 'Foreign key constraint failed',
        message: 'A entidade referenciada ou o usuÃ¡rio nÃ£o existe no banco de dados.',
      });
    }

    reply.send(error);
  });

  // Tolera requisiÃ§Ãµes com Content-Type: application/json e corpo vazio (ex: DELETE)
  app.addContentTypeParser(
    'application/json',
    { parseAs: 'string' },
    (_req, body, done) => {
      const rawBody = (body as string | undefined)?.trim();
      if (!rawBody || rawBody.length === 0) {
        done(null, undefined);
        return;
      }
      try {
        done(null, JSON.parse(rawBody));
      } catch (err) {
        const error = err as Error & { statusCode?: number };
        error.statusCode = 400;
        done(error, undefined);
      }
    },
  );

  await app.register(swagger, {
    openapi: {
      info: {
        title: 'Health Tracker API',
        description:
          'API local para acompanhamento de humor, medicamentos, sintomas, sono e refeiÃ§Ãµes.',
        version: '1.0.0',
      },
      tags: [
        { name: 'mood', description: 'Registros de humor' },
        { name: 'medications', description: 'Medicamentos e tomadas' },
        { name: 'symptoms', description: 'CatÃ¡logo e ocorrÃªncias de sintomas' },
        { name: 'sleep', description: 'EpisÃ³dios de sono' },
        { name: 'meals', description: 'RefeiÃ§Ãµes e fotos' },
        { name: 'activities', description: 'Atividades e eventos do dia' },
        { name: 'appointments', description: 'Consultas mÃ©dicas' },
        { name: 'biometrics', description: 'Registros biomÃ©tricos (peso e altura)' },
        { name: 'dashboard', description: 'Dados agregados para o grÃ¡fico e visÃ£o diÃ¡ria' },
        { name: 'family', description: 'Gerenciamento de membros e dependentes' },
        { name: 'tags', description: 'CatÃ¡logo e categorizaÃ§Ã£o de tags' },
        { name: 'events', description: 'Eventos de calendÃ¡rio' },
        { name: 'calendar', description: 'Feed unificado do calendÃ¡rio' },
        { name: 'lists', description: 'Listas personalizadas e checklists' },
        { name: 'finance', description: 'MÃ³dulo financeiro: receitas, despesas, contas fixas e orÃ§amento' },
        { name: 'backup', description: 'Backup e restauraÃ§Ã£o de dados em formato JSON' },
        { name: 'recipes', description: 'CatÃ¡logo de receitas culinÃ¡rias e ingredientes' },
        { name: 'health', description: 'Monitoramento de integridade e conectividade local' },
        { name: 'cycle', description: 'Rastreamento de ciclo menstrual, fluxo e sintomas' },
        { name: 'plants', description: 'Diário de cultivo, rotina de cuidados e evolução de plantas' },
      ],
    },
  });
  await app.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: false,
    },
  });

  await app.register(cors, {
    origin: process.env.WEB_ORIGIN?.split(',').map((origin) => origin.trim()) ?? [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
    ],
  });
  await app.register(multipart, {
    limits: {
      fileSize: 25 * 1024 * 1024,
      files: 10,
    },
  });
  await app.register(fastifyStatic, {
    root: getUploadsDir(),
    prefix: '/uploads/',
    decorateReply: false,
  });

  await app.register(moodRoutes);
  await app.register(medicationRoutes);
  await app.register(symptomRoutes);
  await app.register(sleepRoutes);
  await app.register(mealRoutes);
  await app.register(activityRoutes);
  await app.register(substanceRoutes);
  await app.register(appointmentRoutes);
  await app.register(biometricRoutes);
  await app.register(dashboardRoutes);
  await app.register(dailySummaryRoutes);
  await app.register(familyRoutes);
  await app.register(tagRoutes);
  await app.register(eventRoutes);
  await app.register(calendarRoutes);
  await app.register(listRoutes);
  await app.register(integrationRoutes);
  await app.register(financeRoutes);
  await app.register(backupRoutes);
  await app.register(recipeRoutes);
  await app.register(healthRoutes);
  await app.register(routineRoutes);
  await app.register(habitRoutes);
  await app.register(cycleRoutes);
  await app.register(mealPlansRoutes);
  await app.register(userPreferencesRoutes);
  await app.register(plantRoutes);

  const isProd = process.env.NODE_ENV === 'production';
  if (isProd) {
    const webDistPath = fileURLToPath(new URL('../../web/dist', import.meta.url));
    await app.register(fastifyStatic, {
      root: webDistPath,
      prefix: '/',
    });

    app.setNotFoundHandler((req, reply) => {
      if (
        req.url.startsWith('/api') ||
        req.url.startsWith('/uploads') ||
        req.url.startsWith('/docs')
      ) {
        reply.code(404).send({ error: 'Not Found' });
      } else {
        reply.sendFile('index.html');
      }
    });
  }

  return app;
}
