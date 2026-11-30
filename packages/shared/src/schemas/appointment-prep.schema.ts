import { z } from 'zod';

export const appointmentPrepSectionInputSchema = z.object({
  title: z.string().trim().min(1, 'O nome da aba é obrigatório').max(60, 'Máximo de 60 caracteres'),
});

export const updateAppointmentPrepSectionSchema = z
  .object({
    title: z.string().trim().min(1, 'O nome da aba é obrigatório').max(60, 'Máximo de 60 caracteres').optional(),
    position: z.number().int().min(0).optional(),
  })
  .refine((values) => Object.keys(values).length > 0, {
    message: 'Ao menos um campo da seção deve ser informado',
  });

export const appointmentPrepItemInputSchema = z.object({
  label: z.string().trim().min(1, 'O tópico principal é obrigatório').max(180, 'Máximo de 180 caracteres'),
  note: z.string().trim().max(1000, 'Máximo de 1000 caracteres').optional().nullable(),
  isChecked: z.boolean().optional(),
  position: z.number().int().min(0).optional(),
});

export const updateAppointmentPrepItemSchema = z
  .object({
    label: z.string().trim().min(1, 'O tópico principal é obrigatório').max(180, 'Máximo de 180 caracteres').optional(),
    note: z.string().trim().max(1000, 'Máximo de 1000 caracteres').optional().nullable(),
    isChecked: z.boolean().optional(),
    position: z.number().int().min(0).optional(),
    sectionId: z.string().uuid().optional(),
  })
  .refine((values) => Object.keys(values).length > 0, {
    message: 'Ao menos um campo do item deve ser informado',
  });

export const applyAppointmentPrepTemplateSchema = z.object({
  specialty: z.string().trim().min(1).max(100).optional(),
});

export type AppointmentPrepSectionInput = z.infer<typeof appointmentPrepSectionInputSchema>;
export type UpdateAppointmentPrepSectionInput = z.infer<typeof updateAppointmentPrepSectionSchema>;
export type AppointmentPrepItemInput = z.infer<typeof appointmentPrepItemInputSchema>;
export type UpdateAppointmentPrepItemInput = z.infer<typeof updateAppointmentPrepItemSchema>;
export type ApplyAppointmentPrepTemplateInput = z.infer<typeof applyAppointmentPrepTemplateSchema>;

export type AppointmentPrepItem = {
  id: string;
  sectionId: string;
  appointmentId: string;
  userId: string;
  label: string;
  note: string | null;
  isChecked: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
};

export type AppointmentPrepSection = {
  id: string;
  appointmentId: string;
  userId: string;
  title: string;
  position: number;
  items: AppointmentPrepItem[];
  createdAt: string;
  updatedAt: string;
};

export type AppointmentPrepSummary = {
  totalItems: number;
  checkedItems: number;
  sectionCount: number;
};

export const DEFAULT_APPOINTMENT_PREP_TEMPLATE = [
  'Sintomas e Queixas',
  'Medicações e Exames',
  'Dúvidas Gerais',
] as const;

export const APPOINTMENT_PREP_TEMPLATES: Record<string, readonly string[]> = {
  Psiquiatria: ['Sono', 'Medicações e Efeitos', 'Humor e Sintomas', 'Exames'],
  Psicologia: ['Acontecimentos Recentes', 'Emoções e Gatilhos', 'Combinados e Dúvidas'],
  'Clínico Geral': ['Sintomas Atuais', 'Exames e Check-up', 'Medicações e Receitas'],
  Cardiologia: ['Pressão e Sintomas', 'Exames Cardíacos', 'Medicações e Exercícios'],
  Dermatologia: ['Pele e Lesões', 'Produtos em Uso', 'Procedimentos e Dúvidas'],
  Endocrinologia: ['Exames e Hormônios', 'Energia, Peso e Sono', 'Medicações e Ajustes'],
  Ginecologia: ['Ciclo e Sintomas', 'Exames Preventivos', 'Contracepção e Dúvidas'],
  Neurologia: ['Cefaleia e Sintomas', 'Sono e Memória', 'Medicações e Exames'],
  Nutrição: ['Rotina Alimentar', 'Metas e Dificuldades', 'Exames e Suplementos'],
  Oftalmologia: ['Visão e Sintomas', 'Grau e Lentes', 'Exames e Colírios'],
  Ortopedia: ['Dores e Mobilidade', 'Exames de Imagem', 'Fisioterapia e Treinos'],
  Otorrinolaringologia: ['Respiração, Garganta e Ouvido', 'Crises e Alergias', 'Exames e Dúvidas'],
  Urologia: ['Sintomas Urinários', 'Exames', 'Dúvidas Gerais'],
};

function normalizeSpecialtyKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const NORMALIZED_TEMPLATE_MAP = new Map<string, readonly string[]>(
  Object.entries(APPOINTMENT_PREP_TEMPLATES).map(([key, tabs]) => [normalizeSpecialtyKey(key), tabs]),
);

export function getAppointmentPrepTemplate(specialty?: string | null): string[] {
  if (specialty && specialty.trim()) {
    const matched = NORMALIZED_TEMPLATE_MAP.get(normalizeSpecialtyKey(specialty));
    if (matched) {
      return [...matched];
    }
  }
  return [...DEFAULT_APPOINTMENT_PREP_TEMPLATE];
}
