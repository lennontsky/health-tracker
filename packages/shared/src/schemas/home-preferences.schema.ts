import { z } from 'zod';

export const HOME_WIDGET_IDS = [
  'dailyOverview',
  'medications',
  'habits',
  'mealPlan',
  'timeline',
  'physicalActivity',
  'shortcuts',
  'appointments',
  'lists',
] as const;

export type HomeWidgetId = (typeof HOME_WIDGET_IDS)[number];

export const homeWidgetIdSchema = z.enum(HOME_WIDGET_IDS);

export const HOME_WIDGET_COLUMNS = ['main', 'sidebar', 'full'] as const;

export type HomeWidgetColumn = (typeof HOME_WIDGET_COLUMNS)[number];

export const homeWidgetColumnSchema = z.enum(HOME_WIDGET_COLUMNS);

export const DEFAULT_HOME_WIDGET_COLUMNS: Record<HomeWidgetId, HomeWidgetColumn> = {
  dailyOverview: 'full',
  medications: 'main',
  habits: 'main',
  mealPlan: 'main',
  timeline: 'main',
  physicalActivity: 'main',
  shortcuts: 'sidebar',
  appointments: 'sidebar',
  lists: 'sidebar',
};

export const homeWidgetConfigSchema = z.object({
  id: homeWidgetIdSchema,
  visible: z.boolean(),
  order: z.number().int().min(0),
  column: homeWidgetColumnSchema.optional(),
});

export type HomeWidgetConfig = z.infer<typeof homeWidgetConfigSchema>;

export const userHomePreferencesSchema = z.object({
  widgets: z.array(homeWidgetConfigSchema),
});

export type UserHomePreferences = z.infer<typeof userHomePreferencesSchema>;

export const updateHomePreferencesInputSchema = z.object({
  widgets: z.array(homeWidgetConfigSchema),
  subjectId: z.string().uuid().optional(),
});

export type UpdateHomePreferencesInput = z.infer<typeof updateHomePreferencesInputSchema>;

export interface HomeWidgetMetadata {
  id: HomeWidgetId;
  label: string;
  description: string;
}

export const HOME_WIDGET_METADATA: Record<HomeWidgetId, HomeWidgetMetadata> = {
  dailyOverview: {
    id: 'dailyOverview',
    label: 'Visão Diária',
    description: 'Data de hoje e contador de registros',
  },
  medications: {
    id: 'medications',
    label: 'Medicamentos do Dia',
    description: 'Doses agendadas e pendentes para hoje',
  },
  habits: {
    id: 'habits',
    label: 'Hábitos e Rituais',
    description: 'Check-in de hábitos e sequência atual',
  },
  mealPlan: {
    id: 'mealPlan',
    label: 'Cardápio de Hoje',
    description: 'Planejamento de refeições e receitas do dia',
  },
  timeline: {
    id: 'timeline',
    label: 'Linha do Tempo Cronológica',
    description: 'Feed de eventos e registros organizados por horário',
  },
  physicalActivity: {
    id: 'physicalActivity',
    label: 'Mural de Atividades da Família',
    description: 'Treinos, fotos estilo polaroid e reações',
  },
  shortcuts: {
    id: 'shortcuts',
    label: 'Atalhos Rápidos',
    description: 'Botões rápidos para registrar humor, refeição, sono, etc.',
  },
  appointments: {
    id: 'appointments',
    label: 'Próxima Consulta',
    description: 'Destaque de consultas e compromissos agendados',
  },
  lists: {
    id: 'lists',
    label: 'Listas Rápidas',
    description: 'Listas de tarefas, compras e itens pendentes',
  },
};

export const DEFAULT_HOME_WIDGETS: HomeWidgetConfig[] = [
  { id: 'dailyOverview', visible: true, order: 0, column: 'full' },
  { id: 'medications', visible: true, order: 1, column: 'main' },
  { id: 'habits', visible: true, order: 2, column: 'main' },
  { id: 'mealPlan', visible: true, order: 3, column: 'main' },
  { id: 'timeline', visible: true, order: 4, column: 'main' },
  { id: 'physicalActivity', visible: true, order: 5, column: 'main' },
  { id: 'shortcuts', visible: true, order: 6, column: 'sidebar' },
  { id: 'appointments', visible: true, order: 7, column: 'sidebar' },
  { id: 'lists', visible: true, order: 8, column: 'sidebar' },
];
