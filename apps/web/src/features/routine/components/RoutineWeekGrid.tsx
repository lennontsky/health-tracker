import React, { useEffect, useRef } from 'react';
import type { RoutineBlock } from '@health-tracker/shared';
import { ROUTINE_AREA_METADATA } from '@health-tracker/shared';
import { Plus } from 'lucide-react';

interface RoutineWeekGridProps {
  blocks: RoutineBlock[];
  onSelectSlot: (dayOfWeek: number, hour: number) => void;
  onSelectBlock: (block: RoutineBlock) => void;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_HEIGHT = 56; // 56px por hora

export const DAYS_CONFIG = [
  { dayOfWeek: 1, label: 'Segunda', short: 'Seg' },
  { dayOfWeek: 2, label: 'Terça', short: 'Ter' },
  { dayOfWeek: 3, label: 'Quarta', short: 'Qua' },
  { dayOfWeek: 4, label: 'Quinta', short: 'Qui' },
  { dayOfWeek: 5, label: 'Sexta', short: 'Sex' },
  { dayOfWeek: 6, label: 'Sábado', short: 'Sáb' },
  { dayOfWeek: 0, label: 'Domingo', short: 'Dom' },
];

interface RenderSegment {
  id: string;
  block: RoutineBlock;
  startMinutes: number;
  durationMinutes: number;
  isContinuation?: boolean;
}

function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export const RoutineWeekGrid: React.FC<RoutineWeekGridProps> = ({
  blocks,
  onSelectSlot,
  onSelectBlock,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollContainerRef.current) {
      // Começa com scroll às 07:00
      scrollContainerRef.current.scrollTop = 7 * HOUR_HEIGHT;
    }
  }, []);

  // Agrupa os segmentos que pertencem a cada dia da semana (0 a 6)
  const segmentsByDay: Record<number, RenderSegment[]> = {
    0: [],
    1: [],
    2: [],
    3: [],
    4: [],
    5: [],
    6: [],
  };

  for (const block of blocks) {
    const startM = parseTimeToMinutes(block.startTime);
    const endM = parseTimeToMinutes(block.endTime);

    for (const d of block.daysOfWeek) {
      if (endM > startM) {
        // Bloco dentro do mesmo dia (ex: 09:00 às 18:00)
        segmentsByDay[d].push({
          id: `${block.id}-${d}-same`,
          block,
          startMinutes: startM,
          durationMinutes: endM - startM,
        });
      } else {
        // Bloco que atravessa a meia-noite (ex: 23:00 às 07:00)
        // Parte 1: Dia d (23:00 às 24:00)
        segmentsByDay[d].push({
          id: `${block.id}-${d}-part1`,
          block,
          startMinutes: startM,
          durationMinutes: 1440 - startM,
        });

        // Parte 2: Dia seguinte (00:00 às 07:00)
        const nextDay = (d + 1) % 7;
        segmentsByDay[nextDay].push({
          id: `${block.id}-${nextDay}-part2`,
          block,
          startMinutes: 0,
          durationMinutes: endM,
          isContinuation: true,
        });
      }
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden flex flex-col">
      {/* Cabeçalho fixo com os dias */}
      <div className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/40">
        <div className="grid grid-cols-[56px_repeat(7,1fr)]">
          <div className="p-2.5 text-center text-[11px] font-semibold text-slate-400 border-r border-slate-200 dark:border-slate-800">
            Horário
          </div>
          {DAYS_CONFIG.map((d) => (
            <div
              key={d.dayOfWeek}
              className="p-2.5 text-center border-r last:border-r-0 border-slate-200 dark:border-slate-800"
            >
              <span className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                {d.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Grid com scroll vertical de 24 horas */}
      <div
        ref={scrollContainerRef}
        className="max-h-[620px] overflow-y-auto overflow-x-hidden relative"
      >
        <div
          className="grid grid-cols-[56px_repeat(7,1fr)] relative"
          style={{ height: `${24 * HOUR_HEIGHT}px` }}
        >
          {/* Marcadores de hora */}
          <div className="border-r border-slate-200 dark:border-slate-800 select-none bg-slate-50/50 dark:bg-slate-900/50">
            {HOURS.map((hour) => (
              <div
                key={hour}
                className="relative text-right pr-2 text-[11px] font-medium text-slate-400"
                style={{ height: `${HOUR_HEIGHT}px` }}
              >
                <span className="relative -top-2">
                  {hour.toString().padStart(2, '0')}:00
                </span>
              </div>
            ))}
          </div>

          {/* 7 Colunas para os dias da semana */}
          {DAYS_CONFIG.map((d) => {
            const daySegments = segmentsByDay[d.dayOfWeek] || [];

            return (
              <div
                key={d.dayOfWeek}
                className="relative border-r last:border-r-0 border-slate-200 dark:border-slate-800"
              >
                {/* Linhas de cada hora (clique para adicionar) */}
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    onClick={() => onSelectSlot(d.dayOfWeek, hour)}
                    title={`Clique para adicionar bloco na ${d.label} às ${hour}:00`}
                    className="group border-b border-slate-100 hover:bg-indigo-50/30 dark:border-slate-800/60 dark:hover:bg-indigo-950/20 cursor-pointer transition-colors relative"
                    style={{ height: `${HOUR_HEIGHT}px` }}
                  >
                    <Plus className="hidden group-hover:block absolute right-1.5 top-1.5 h-3.5 w-3.5 text-indigo-400 dark:text-indigo-500 opacity-60" />
                  </div>
                ))}

                {/* Blocos de Rotina proporcionais */}
                {daySegments.map((seg) => {
                  const meta = ROUTINE_AREA_METADATA[seg.block.area];
                  const top = (seg.startMinutes / 60) * HOUR_HEIGHT;
                  const height = Math.max(24, (seg.durationMinutes / 60) * HOUR_HEIGHT - 2);

                  return (
                    <div
                      key={seg.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectBlock(seg.block);
                      }}
                      style={{
                        top: `${top}px`,
                        height: `${height}px`,
                        borderLeftColor: meta.color,
                      }}
                      className="absolute inset-x-1 z-10 cursor-pointer rounded-lg border-l-4 bg-white/95 dark:bg-slate-800/95 p-1.5 shadow-sm hover:shadow-md hover:ring-2 hover:ring-indigo-500/50 transition-all flex flex-col justify-start overflow-hidden border border-slate-200 dark:border-slate-700"
                    >
                      <div className="flex items-center gap-1 min-w-0">
                        <span className="text-xs shrink-0">{meta.icon}</span>
                        <span className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                          {seg.block.title}
                        </span>
                      </div>

                      {height > 36 && (
                        <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {seg.block.startTime} - {seg.block.endTime}
                        </div>
                      )}

                      {height > 52 && seg.block.notes && (
                        <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-auto truncate italic">
                          {seg.block.notes}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
