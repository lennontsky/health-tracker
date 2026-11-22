import { z } from 'zod';

export const PLANT_PHASES = [
  'germination',
  'seedling',
  'vegetative',
  'flowering',
  'harvested',
  'archived',
] as const;

export const plantPhaseSchema = z.enum(PLANT_PHASES);
export type PlantPhase = z.infer<typeof plantPhaseSchema>;

export const PLANT_PHASE_METADATA: Record<
  PlantPhase,
  { label: string; icon: string; color: string }
> = {
  germination: { label: 'Germinação', icon: '🌱', color: '#f59e0b' },
  seedling: { label: 'Muda / Plântula', icon: '🌿', color: '#84cc16' },
  vegetative: { label: 'Vegetativo', icon: '🪴', color: '#10b981' },
  flowering: { label: 'Floração', icon: '🌸', color: '#a855f7' },
  harvested: { label: 'Colhida', icon: '🌾', color: '#f97316' },
  archived: { label: 'Arquivada', icon: '📦', color: '#64748b' },
};

export const PLANT_ENVIRONMENTS = ['indoor', 'outdoor'] as const;
export const plantEnvironmentSchema = z.enum(PLANT_ENVIRONMENTS);
export type PlantEnvironment = z.infer<typeof plantEnvironmentSchema>;

export const PLANT_ENVIRONMENT_LABELS: Record<PlantEnvironment, string> = {
  indoor: 'Indoor (Cultivo Interno)',
  outdoor: 'Outdoor (Externo / Solar)',
};

export const PLANT_PHOTOPERIODS = [
  '18/6',
  '12/12',
  '20/4',
  '24/0',
  'natural',
  'custom',
] as const;

export const plantPhotoperiodSchema = z.enum(PLANT_PHOTOPERIODS);
export type PlantPhotoperiod = z.infer<typeof plantPhotoperiodSchema>;

export const PLANT_PHOTOPERIOD_LABELS: Record<PlantPhotoperiod, string> = {
  '18/6': '18h Luz / 6h Escuro',
  '12/12': '12h Luz / 12h Escuro',
  '20/4': '20h Luz / 4h Escuro',
  '24/0': '24h Luz Contínua',
  natural: 'Luz Natural',
  custom: 'Personalizado',
};

export const PLANT_LOG_EVENT_TYPES = [
  'watering',
  'nutrient',
  'led_on',
  'led_off',
  'pruning',
  'photo_update',
] as const;

export const plantLogEventTypeSchema = z.enum(PLANT_LOG_EVENT_TYPES);
export type PlantLogEventType = z.infer<typeof plantLogEventTypeSchema>;

export const PLANT_LOG_EVENT_METADATA: Record<
  PlantLogEventType,
  { label: string; icon: string; color: string }
> = {
  watering: { label: 'Rega', icon: '💧', color: '#0ea5e9' },
  nutrient: { label: 'Nutriente', icon: '🧪', color: '#8b5cf6' },
  led_on: { label: 'LED Ligado', icon: '💡', color: '#eab308' },
  led_off: { label: 'LED Desligado', icon: '🌑', color: '#475569' },
  pruning: { label: 'Poda / Manejo', icon: '✂️', color: '#10b981' },
  photo_update: { label: 'Evolução / Foto', icon: '📸', color: '#ec4899' },
};

export const PLANT_TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const optionalTimeField = z
  .string()
  .regex(PLANT_TIME_REGEX, 'Formato de hora inválido (esperado HH:mm)')
  .optional()
  .nullable();

export const plantEditableFieldsSchema = z.object({
  name: z.string().trim().min(1, 'Nome da planta é obrigatório').max(100, 'Nome muito longo'),
  species: z.string().trim().max(120, 'Espécie muito longa').optional().nullable(),
  environment: plantEnvironmentSchema,
  startedAt: z.string().datetime().optional(),
  coverPhotoUrl: z.string().trim().max(500).optional().nullable(),
  phase: plantPhaseSchema,
  phaseStartedAt: z.string().datetime().optional(),
  photoperiod: plantPhotoperiodSchema,
  customPhotoperiod: z.string().trim().max(30, 'Fotoperíodo personalizado muito longo').optional().nullable(),
  ledOnTime: optionalTimeField,
  ledOffTime: optionalTimeField,
  notes: z.string().trim().max(4000, 'Notas muito longas').optional().nullable(),
});

export const basePlantInputSchema = plantEditableFieldsSchema.extend({
  environment: plantEnvironmentSchema.default('indoor'),
  phase: plantPhaseSchema.default('germination'),
  photoperiod: plantPhotoperiodSchema.default('18/6'),
});

export const createPlantSchema = basePlantInputSchema.refine(
  (data) => {
    if (data.photoperiod !== 'custom') return true;
    return Boolean(data.customPhotoperiod && data.customPhotoperiod.trim().length > 0);
  },
  {
    message: 'Informe o fotoperíodo personalizado quando selecionar a opção Personalizado',
    path: ['customPhotoperiod'],
  },
);

export const basePlantUpdateSchema = plantEditableFieldsSchema.partial();

export const updatePlantSchema = basePlantUpdateSchema
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar a planta',
  })
  .refine(
    (data) => {
      if (data.photoperiod !== 'custom') return true;
      return Boolean(data.customPhotoperiod && data.customPhotoperiod.trim().length > 0);
    },
    {
      message: 'Informe o fotoperíodo personalizado quando selecionar a opção Personalizado',
      path: ['customPhotoperiod'],
    },
  );

export type CreatePlantInput = z.input<typeof createPlantSchema>;
export type UpdatePlantInput = z.infer<typeof updatePlantSchema>;

export const plantLogEditableFieldsSchema = z.object({
  eventType: plantLogEventTypeSchema,
  plantPhase: plantPhaseSchema.optional(),
  loggedAt: z.string().datetime().optional(),
  waterVolumeMl: z.number().int().min(0, 'Volume não pode ser negativo').max(100000).optional().nullable(),
  nutrientName: z.string().trim().max(120, 'Nome do nutriente muito longo').optional().nullable(),
  nutrientDosage: z.string().trim().max(60, 'Dosagem muito longa').optional().nullable(),
  pruningAction: z.string().trim().max(120, 'Descrição do manejo muito longa').optional().nullable(),
  heightCm: z.number().min(0, 'Altura não pode ser negativa').max(10000).optional().nullable(),
  photoUrl: z.string().trim().max(500).optional().nullable(),
  setAsCoverPhoto: z.boolean().optional(),
  notes: z.string().trim().max(2000, 'Observações muito longas').optional().nullable(),
});

export const basePlantLogInputSchema = plantLogEditableFieldsSchema.extend({
  setAsCoverPhoto: z.boolean().optional().default(false),
});

export const createPlantLogSchema = basePlantLogInputSchema;

export const basePlantLogUpdateSchema = plantLogEditableFieldsSchema.partial();

export const updatePlantLogSchema = basePlantLogUpdateSchema
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar o registro',
  });

export type CreatePlantLogInput = z.input<typeof createPlantLogSchema>;
export type UpdatePlantLogInput = z.infer<typeof updatePlantLogSchema>;

export const batchLedSchema = z.object({
  action: z.enum(['led_on', 'led_off']),
  loggedAt: z.string().datetime().optional(),
  plantIds: z.array(z.string().uuid()).optional(),
  notes: z.string().trim().max(500).optional().nullable(),
});

export type BatchLedInput = z.input<typeof batchLedSchema>;

export interface Plant {
  id: string;
  userId: string;
  familyId?: string | null;
  createdByUserId?: string | null;
  name: string;
  species: string | null;
  environment: PlantEnvironment;
  startedAt: string;
  coverPhotoUrl: string | null;
  phase: PlantPhase;
  phaseStartedAt: string;
  photoperiod: PlantPhotoperiod;
  customPhotoperiod: string | null;
  ledOnTime: string | null;
  ledOffTime: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PlantLogAuthor {
  id: string;
  name: string;
  avatarUrl?: string | null;
}

export interface PlantLog {
  id: string;
  plantId: string;
  userId: string;
  familyId?: string | null;
  createdByUserId?: string | null;
  createdByUser?: PlantLogAuthor | null;
  eventType: PlantLogEventType;
  plantPhase: PlantPhase;
  loggedAt: string;
  waterVolumeMl: number | null;
  nutrientName: string | null;
  nutrientDosage: string | null;
  pruningAction: string | null;
  heightCm: number | null;
  photoUrl: string | null;
  notes: string | null;
  createdAt: string;
}

export interface PlantWithSummary extends Plant {
  latestWateringLog: PlantLog | null;
  latestNutrientLog: PlantLog | null;
  latestLedLog: PlantLog | null;
  firstPhotoLog: PlantLog | null;
  latestPhotoLog: PlantLog | null;
  logsCount: number;
}

export interface PlantDetail extends Plant {
  logs: PlantLog[];
}

export interface BatchLedResponse {
  action: 'led_on' | 'led_off';
  loggedAt: string;
  updatedCount: number;
  logs: PlantLog[];
}
