import {
  ApplyRoutinePresetInput,
  ROUTINE_AREA_METADATA,
  ROUTINE_AREAS,
  RoutineArea,
  RoutineAreaSummary,
  RoutineBlock,
  RoutineBlockInput,
  RoutineSummary,
} from '@health-tracker/shared';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { db } from '../../db/client.js';
import { routineBlocks } from '../../db/schema.js';

export function calculateBlockDurationMinutes(startTime: string, endTime: string): number {
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);
  const startTotal = startH * 60 + startM;
  const endTotal = endH * 60 + endM;

  if (endTotal > startTotal) {
    return endTotal - startTotal;
  }
  // Overnight block: e.g. 23:00 to 07:00 (1h + 7h = 8h)
  return 24 * 60 - startTotal + endTotal;
}

function formatRoutineBlock(row: typeof routineBlocks.$inferSelect): RoutineBlock {
  let days: number[] = [];
  try {
    days = typeof row.daysOfWeek === 'string' ? JSON.parse(row.daysOfWeek) : row.daysOfWeek;
  } catch {
    days = [];
  }
  return {
    id: row.id,
    userId: row.userId,
    subjectId: row.subjectId ?? null,
    title: row.title,
    area: row.area as RoutineArea,
    daysOfWeek: Array.isArray(days) ? days : [],
    startTime: row.startTime,
    endTime: row.endTime,
    color: row.color ?? null,
    notes: row.notes ?? null,
    createdAt: row.createdAt,
  };
}

export function calculateWeeklyRoutineSummary(blocks: RoutineBlock[]): RoutineSummary {
  const TOTAL_WEEK_MINUTES = 7 * 24 * 60; // 10080 minutes (168h)
  const areaMinutesMap: Record<RoutineArea, number> = {
    work: 0,
    sleep: 0,
    fitness: 0,
    study: 0,
    family: 0,
    meals: 0,
    leisure: 0,
    other: 0,
  };

  for (const block of blocks) {
    const duration = calculateBlockDurationMinutes(block.startTime, block.endTime);
    const weeklyDuration = duration * (block.daysOfWeek.length || 0);
    if (areaMinutesMap[block.area] !== undefined) {
      areaMinutesMap[block.area] += weeklyDuration;
    } else {
      areaMinutesMap.other += weeklyDuration;
    }
  }

  let totalAllocatedMinutes = 0;
  const areas: RoutineAreaSummary[] = ROUTINE_AREAS.map((areaKey) => {
    const totalMinutes = areaMinutesMap[areaKey] || 0;
    totalAllocatedMinutes += totalMinutes;
    const meta = ROUTINE_AREA_METADATA[areaKey];
    return {
      area: areaKey,
      label: meta.label,
      color: meta.color,
      icon: meta.icon,
      totalMinutes,
      totalHours: Math.round((totalMinutes / 60) * 10) / 10,
      percentage: Math.round((totalMinutes / TOTAL_WEEK_MINUTES) * 1000) / 10,
    };
  });

  const freeMinutes = Math.max(0, TOTAL_WEEK_MINUTES - totalAllocatedMinutes);
  const freeHours = Math.round((freeMinutes / 60) * 10) / 10;
  const freePercentage = Math.round((freeMinutes / TOTAL_WEEK_MINUTES) * 1000) / 10;

  return {
    totalWeekMinutes: TOTAL_WEEK_MINUTES,
    totalWeekHours: 168,
    totalAllocatedMinutes,
    totalAllocatedHours: Math.round((totalAllocatedMinutes / 60) * 10) / 10,
    freeMinutes,
    freeHours,
    freePercentage,
    areas,
  };
}

export async function listRoutineBlocks(
  userId: string,
  subjectId?: string,
): Promise<RoutineBlock[]> {
  const conditions = [eq(routineBlocks.userId, userId)];
  if (subjectId) {
    conditions.push(eq(routineBlocks.subjectId, subjectId));
  }

  const rows = await db
    .select()
    .from(routineBlocks)
    .where(and(...conditions))
    .orderBy(asc(routineBlocks.startTime), asc(routineBlocks.title));

  return rows.map(formatRoutineBlock);
}

export async function getRoutineBlockById(
  userId: string,
  id: string,
): Promise<RoutineBlock | null> {
  const [row] = await db
    .select()
    .from(routineBlocks)
    .where(and(eq(routineBlocks.userId, userId), eq(routineBlocks.id, id)))
    .limit(1);

  return row ? formatRoutineBlock(row) : null;
}

export async function createRoutineBlock(
  userId: string,
  input: RoutineBlockInput,
): Promise<RoutineBlock> {
  const now = new Date().toISOString();
  const id = randomUUID();

  const [row] = await db
    .insert(routineBlocks)
    .values({
      id,
      userId,
      subjectId: input.subjectId ?? null,
      title: input.title,
      area: input.area,
      daysOfWeek: JSON.stringify(input.daysOfWeek),
      startTime: input.startTime,
      endTime: input.endTime,
      color: input.color ?? null,
      notes: input.notes ?? null,
      createdAt: now,
    })
    .returning();

  return formatRoutineBlock(row);
}

export async function updateRoutineBlock(
  userId: string,
  id: string,
  input: RoutineBlockInput,
): Promise<RoutineBlock | null> {
  const existing = await getRoutineBlockById(userId, id);
  if (!existing) {
    return null;
  }

  const [row] = await db
    .update(routineBlocks)
    .set({
      subjectId: input.subjectId !== undefined ? input.subjectId : existing.subjectId,
      title: input.title,
      area: input.area,
      daysOfWeek: JSON.stringify(input.daysOfWeek),
      startTime: input.startTime,
      endTime: input.endTime,
      color: input.color !== undefined ? input.color : existing.color,
      notes: input.notes !== undefined ? input.notes : existing.notes,
    })
    .where(and(eq(routineBlocks.userId, userId), eq(routineBlocks.id, id)))
    .returning();

  return row ? formatRoutineBlock(row) : null;
}

export async function deleteRoutineBlock(userId: string, id: string): Promise<boolean> {
  const [deleted] = await db
    .delete(routineBlocks)
    .where(and(eq(routineBlocks.userId, userId), eq(routineBlocks.id, id)))
    .returning();

  return Boolean(deleted);
}

export async function getRoutineSummary(
  userId: string,
  subjectId?: string,
): Promise<RoutineSummary> {
  const blocks = await listRoutineBlocks(userId, subjectId);
  return calculateWeeklyRoutineSummary(blocks);
}

const PRESET_DEFINITIONS: Record<
  ApplyRoutinePresetInput['presetId'],
  Array<Omit<RoutineBlockInput, 'subjectId'>>
> = {
  standard: [
    {
      title: 'Sono Reparador',
      area: 'sleep',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      startTime: '23:00',
      endTime: '07:00',
      notes: 'Higiene do sono e descanso consistente',
    },
    {
      title: 'Jornada de Trabalho',
      area: 'work',
      daysOfWeek: [1, 2, 3, 4, 5],
      startTime: '09:00',
      endTime: '18:00',
      notes: 'Foco profissional e reuniões',
    },
    {
      title: 'Almoço & Pausa',
      area: 'meals',
      daysOfWeek: [1, 2, 3, 4, 5],
      startTime: '12:30',
      endTime: '13:30',
      notes: 'Pausa digestiva',
    },
    {
      title: 'Exercício / Academia',
      area: 'fitness',
      daysOfWeek: [1, 3, 5],
      startTime: '07:30',
      endTime: '08:30',
      notes: 'Musculação ou cardio',
    },
    {
      title: 'Tempo em Família',
      area: 'family',
      daysOfWeek: [0, 6],
      startTime: '10:00',
      endTime: '16:00',
      notes: 'Almoço de domingo e momentos com a família',
    },
    {
      title: 'Lazer e Desconexão',
      area: 'leisure',
      daysOfWeek: [5, 6],
      startTime: '20:00',
      endTime: '23:00',
      notes: 'Jogos, séries ou passeios',
    },
  ],
  morning: [
    {
      title: 'Sono Noturno',
      area: 'sleep',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      startTime: '22:00',
      endTime: '06:00',
      notes: 'Acordar cedo com energia',
    },
    {
      title: 'Treino Matinal',
      area: 'fitness',
      daysOfWeek: [1, 2, 3, 4, 5],
      startTime: '06:30',
      endTime: '07:30',
      notes: 'Corrida ou funcional',
    },
    {
      title: 'Café & Planejamento',
      area: 'meals',
      daysOfWeek: [1, 2, 3, 4, 5],
      startTime: '07:30',
      endTime: '08:30',
      notes: 'Café nutritivo e planejamento do dia',
    },
    {
      title: 'Trabalho / Foco',
      area: 'work',
      daysOfWeek: [1, 2, 3, 4, 5],
      startTime: '09:00',
      endTime: '17:00',
      notes: 'Bloco de alta produtividade',
    },
    {
      title: 'Leitura & Estudo',
      area: 'study',
      daysOfWeek: [1, 2, 3, 4],
      startTime: '19:00',
      endTime: '20:30',
      notes: 'Livros e capacitação',
    },
    {
      title: 'Descompressão Noturna',
      area: 'leisure',
      daysOfWeek: [1, 2, 3, 4, 5],
      startTime: '20:30',
      endTime: '22:00',
      notes: 'Relaxamento antes de dormir',
    },
  ],
  home_office: [
    {
      title: 'Sono Reparador',
      area: 'sleep',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      startTime: '23:00',
      endTime: '07:30',
      notes: 'Descanso de 8h30',
    },
    {
      title: 'Caminhada & Alongamento',
      area: 'fitness',
      daysOfWeek: [1, 2, 3, 4, 5],
      startTime: '07:45',
      endTime: '08:30',
      notes: 'Despertar o corpo sem trânsito',
    },
    {
      title: 'Bloco de Foco Matinal',
      area: 'work',
      daysOfWeek: [1, 2, 3, 4, 5],
      startTime: '09:00',
      endTime: '12:00',
      notes: 'Tarefas de alta complexidade',
    },
    {
      title: 'Almoço Desconectado',
      area: 'meals',
      daysOfWeek: [1, 2, 3, 4, 5],
      startTime: '12:00',
      endTime: '13:30',
      notes: 'Comer com calma longe da tela',
    },
    {
      title: 'Bloco de Trabalho Tarde',
      area: 'work',
      daysOfWeek: [1, 2, 3, 4, 5],
      startTime: '13:30',
      endTime: '18:00',
      notes: 'Reuniões e finalizações',
    },
    {
      title: 'Estudo e Projetos Pessoais',
      area: 'study',
      daysOfWeek: [2, 4],
      startTime: '18:30',
      endTime: '20:00',
      notes: 'Projetos paralelos',
    },
    {
      title: 'Tempo em Família & Lazer',
      area: 'family',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      startTime: '20:00',
      endTime: '22:30',
      notes: 'Jantar e descanso com a casa',
    },
  ],
};

export async function applyRoutinePreset(
  userId: string,
  input: ApplyRoutinePresetInput,
): Promise<RoutineBlock[]> {
  const presetBlocks = PRESET_DEFINITIONS[input.presetId] || [];

  if (input.replaceExisting) {
    const conditions = [eq(routineBlocks.userId, userId)];
    if (input.subjectId) {
      conditions.push(eq(routineBlocks.subjectId, input.subjectId));
    }
    await db.delete(routineBlocks).where(and(...conditions));
  }

  const createdBlocks: RoutineBlock[] = [];
  for (const block of presetBlocks) {
    const created = await createRoutineBlock(userId, {
      ...block,
      subjectId: input.subjectId,
    });
    createdBlocks.push(created);
  }

  return createdBlocks;
}
