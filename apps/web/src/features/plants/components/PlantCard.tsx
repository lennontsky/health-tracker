import {
  Camera,
  Droplets,
  FlaskConical,
  Lightbulb,
  Pencil,
  Sprout,
  Sun,
  Trash2,
} from 'lucide-react';
import {
  PLANT_PHASES,
  PLANT_PHASE_METADATA,
  PLANT_PHOTOPERIOD_LABELS,
  type PlantLogEventType,
  type PlantPhase,
  type PlantWithSummary,
} from '@health-tracker/shared';
import { Badge, Card, type BadgeVariant } from '../../../components/ui';
import {
  formatLastNutrient,
  formatLastWatering,
  formatLedStatus,
  formatPhaseDurationLabel,
  formatPlantAgeLabel,
  isPlantLedCurrentlyOn,
} from '../utils/plant-metrics';

const PHASE_BADGE_VARIANTS: Record<PlantPhase, BadgeVariant> = {
  germination: 'amber',
  seedling: 'emerald',
  vegetative: 'emerald',
  flowering: 'violet',
  harvested: 'amber',
  archived: 'neutral',
};

export type PlantCardProps = {
  plant: PlantWithSummary;
  onQuickCare: (plant: PlantWithSummary, eventType: PlantLogEventType) => void;
  onToggleLed: (
    plant: PlantWithSummary,
    event?: React.MouseEvent<HTMLButtonElement>,
  ) => void;
  onEdit: (plant: PlantWithSummary) => void;
  onDelete: (plant: PlantWithSummary) => void;
  onSelect?: (plant: PlantWithSummary) => void;
  isLedPending?: boolean;
};

export function PlantCard({
  plant,
  onQuickCare,
  onToggleLed,
  onEdit,
  onDelete,
  onSelect,
  isLedPending = false,
}: PlantCardProps) {
  const phaseMeta = PLANT_PHASE_METADATA[plant.phase] ?? PLANT_PHASE_METADATA[PLANT_PHASES[0]];
  const ledStatus = formatLedStatus(plant.latestLedLog);
  const ledIsOn = isPlantLedCurrentlyOn(plant);
  const isIndoor = plant.environment === 'indoor';
  const photoperiodText =
    plant.photoperiod === 'custom'
      ? plant.customPhotoperiod || 'Personalizado'
      : plant.photoperiod === 'natural'
      ? PLANT_PHOTOPERIOD_LABELS.natural
      : plant.photoperiod;

  return (
    <Card
      data-testid={`plant-card-${plant.id}`}
      className="flex flex-col justify-between gap-3.5 rounded-2xl border-slate-200/80 p-4 shadow-xs transition hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700"
    >
      <div className="space-y-3">
        {/* Cabeçalho com Foto de Capa + Identificação + Editar/Excluir */}
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => onSelect?.(plant)}
            className="group relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-emerald-50/70 text-left dark:border-slate-700 dark:bg-emerald-950/30"
            aria-label={`Abrir detalhes de ${plant.name}`}
          >
            {plant.coverPhotoUrl ? (
              <img
                src={plant.coverPhotoUrl}
                alt={plant.name}
                className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Sprout className="h-7 w-7" />
              </div>
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <button
                type="button"
                onClick={() => onSelect?.(plant)}
                className="truncate text-left text-base font-semibold text-slate-800 transition hover:text-indigo-600 dark:text-slate-100 dark:hover:text-indigo-400"
              >
                {plant.name}
              </button>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onEdit(plant)}
                  aria-label={`Editar planta ${plant.name}`}
                  title="Editar planta"
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(plant)}
                  aria-label={`Excluir planta ${plant.name}`}
                  title="Excluir planta"
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {plant.species && (
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {plant.species}
              </p>
            )}

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <Badge variant={PHASE_BADGE_VARIANTS[plant.phase]} size="sm">
                <span>{phaseMeta.icon}</span>
                <span>{phaseMeta.label}</span>
              </Badge>
              <Badge variant={isIndoor ? 'indigo' : 'amber'} size="sm">
                {isIndoor ? 'Indoor' : 'Outdoor'}
              </Badge>
              <Badge variant="neutral" size="sm">
                <Sun className="h-3 w-3" />
                <span>{photoperiodText}</span>
              </Badge>
            </div>
          </div>
        </div>

        {/* Idade e tempo na fase (fuso local) */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
            {formatPlantAgeLabel(plant.startedAt)}
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            {formatPhaseDurationLabel(plant.phaseStartedAt)}
          </span>
        </div>

        {/* Indicadores Operacionais */}
        <div className="space-y-1.5 rounded-xl border border-slate-200/70 bg-slate-50/70 p-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
          {isIndoor && (
            <div className="flex items-center justify-between gap-2">
              <span
                className={
                  ledStatus.isOn === true
                    ? 'font-medium text-amber-700 dark:text-amber-300'
                    : 'text-slate-600 dark:text-slate-300'
                }
              >
                {ledStatus.label}
              </span>
              {plant.ledOnTime && plant.ledOffTime && (
                <span className="shrink-0 text-[11px] text-slate-400 dark:text-slate-500">
                  Meta {plant.ledOnTime}–{plant.ledOffTime}
                </span>
              )}
            </div>
          )}
          <p className="truncate">{formatLastWatering(plant.latestWateringLog)}</p>
          <p className="truncate">{formatLastNutrient(plant.latestNutrientLog)}</p>
        </div>
      </div>

      {/* Ações Rápidas */}
      <div className="grid grid-cols-2 gap-2 pt-0.5 sm:flex sm:flex-wrap">
        <button
          type="button"
          onClick={() => onQuickCare(plant, 'watering')}
          className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-2.5 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-900/50 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-950/70"
        >
          <Droplets className="h-3.5 w-3.5 shrink-0" />
          <span>+ Rega</span>
        </button>

        <button
          type="button"
          onClick={() => onQuickCare(plant, 'nutrient')}
          className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-violet-200/80 bg-violet-50/70 px-2.5 py-1.5 text-xs font-medium text-violet-700 transition hover:bg-violet-100 dark:border-violet-900/50 dark:bg-violet-950/40 dark:text-violet-300 dark:hover:bg-violet-950/70"
        >
          <FlaskConical className="h-3.5 w-3.5 shrink-0" />
          <span>+ Nutriente</span>
        </button>

        <button
          type="button"
          onClick={() => onQuickCare(plant, 'photo_update')}
          className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70"
        >
          <Camera className="h-3.5 w-3.5 shrink-0" />
          <span>+ Foto</span>
        </button>

        {isIndoor && (
          <button
            type="button"
            onClick={(e) => onToggleLed(plant, e)}
            disabled={isLedPending}
            className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
              ledIsOn
                ? 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                : 'border-amber-200/90 bg-amber-50/80 text-amber-800 hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/70'
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5 shrink-0" />
            <span>{ledIsOn ? 'Desligar LED' : 'Ligar LED'}</span>
          </button>
        )}
      </div>
    </Card>
  );
}
