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

export const homeWidgetConfigSchema = z.object({
  id: homeWidgetIdSchema,
  visible: z.boolean(),
  order: z.number().int().min(0),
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
  { id: 'dailyOverview', visible: true, order: 0 },
  { id: 'medications', visible: true, order: 1 },
  { id: 'habits', visible: true, order: 2 },
  { id: 'mealPlan', visible: true, order: 3 },
  { id: 'timeline', visible: true, order: 4 },
  { id: 'physicalActivity', visible: true, order: 5 },
  { id: 'shortcuts', visible: true, order: 6 },
  { id: 'appointments', visible: true, order: 7 },
  { id: 'lists', visible: true, order: 8 },
];
