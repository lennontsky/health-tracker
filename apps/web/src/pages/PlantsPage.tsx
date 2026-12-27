import { useState } from 'react';
import { Lightbulb, Plus, Sprout } from 'lucide-react';
import type {
  Plant,
  PlantLogEventType,
  PlantWithSummary,
} from '@health-tracker/shared';
import { PageHeader } from '../components/layout/PageHeader';
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
} from '../components/ui';
import { PlantCard } from '../features/plants/components/PlantCard';
import { PlantCareLogModal } from '../features/plants/components/PlantCareLogModal';
import { PlantFormModal } from '../features/plants/components/PlantFormModal';
import {
  useBatchToggleLed,
  useCreatePlantLog,
  useDeletePlant,
  usePlants,
} from '../features/plants/hooks/usePlants';
import {
  getSuggestedBatchLedAction,
  isPlantLedCurrentlyOn,
} from '../features/plants/utils/plant-metrics';
import {
  resolveEffectOrigin,
  useCinematicEffects,
} from '../contexts/CinematicEffectsContext';

export function PlantsPage() {
  const [includeArchived, setIncludeArchived] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPlant, setEditingPlant] = useState<Plant | null>(null);
  const [careTarget, setCareTarget] = useState<{
    plant: PlantWithSummary;
    eventType: PlantLogEventType;
  } | null>(null);
  const [deletingPlant, setDeletingPlant] = useState<PlantWithSummary | null>(
    null,
  );
  const [pendingLedPlantId, setPendingLedPlantId] = useState<string | null>(
    null,
  );
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const { data: plants = [], isLoading, isError } = usePlants({ includeArchived });
  const batchToggleLed = useBatchToggleLed();
  const createLog = useCreatePlantLog();
  const deletePlant = useDeletePlant();
  const { triggerEffect } = useCinematicEffects();

  const activeIndoorPlants = plants.filter(
    (plant) =>
      plant.environment === 'indoor' &&
      plant.phase !== 'harvested' &&
      plant.phase !== 'archived',
  );
  const suggestedBatchAction = getSuggestedBatchLedAction(plants);

  const handleOpenNew = () => {
    setEditingPlant(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (plant: PlantWithSummary) => {
    setEditingPlant(plant);
    setIsFormOpen(true);
  };

  const handleQuickCare = (
    plant: PlantWithSummary,
    eventType: PlantLogEventType,
  ) => {
    setCareTarget({ plant, eventType });
  };

  const handleToggleLed = async (
    plant: PlantWithSummary,
    event?: React.MouseEvent<HTMLButtonElement>,
  ) => {
    const origin = resolveEffectOrigin(event);
    const nextAction: 'led_on' | 'led_off' = isPlantLedCurrentlyOn(plant)
      ? 'led_off'
      : 'led_on';

    setPendingLedPlantId(plant.id);
    setFeedbackMsg(null);
    try {
      await createLog.mutateAsync({
        plantId: plant.id,
        input: {
          eventType: nextAction,
          plantPhase: plant.phase,
          loggedAt: new Date().toISOString(),
        },
      });
      triggerEffect('led_flash', origin);
      setFeedbackMsg(
        nextAction === 'led_on'
          ? `💡 LED de ${plant.name} marcado como ligado.`
          : `🌑 LED de ${plant.name} marcado como desligado.`,
      );
    } finally {
      setPendingLedPlantId(null);
    }
  };

  const handleBatchLed = async (event?: React.MouseEvent<HTMLButtonElement>) => {
    const origin = resolveEffectOrigin(event);
    setFeedbackMsg(null);
    const result = await batchToggleLed.mutateAsync({
      action: suggestedBatchAction,
      loggedAt: new Date().toISOString(),
    });
    if (result.updatedCount > 0) {
      triggerEffect('led_flash', origin);
    }
    const verb = result.action === 'led_on' ? 'ligado' : 'desligado';
    setFeedbackMsg(
      result.updatedCount > 0
        ? `LED ${verb} em ${result.updatedCount} planta(s) Indoor ativa(s).`
        : 'Nenhuma planta Indoor ativa encontrada para atualizar.',
    );
  };

  const handleConfirmDelete = async () => {
    if (!deletingPlant) return;
    await deletePlant.mutateAsync(deletingPlant.id);
    setDeletingPlant(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          title="Diário de Cultivo"
          description="Acompanhe regas, nutrientes, iluminação e evolução das plantas da casa"
        />

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activeIndoorPlants.length > 0 && (
            <Button
              type="button"
              variant="secondary"
              onClick={(e) => handleBatchLed(e)}
              disabled={batchToggleLed.isPending}
              className="border border-amber-200/80 bg-amber-50/70 text-amber-800 hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-950/70"
            >
              <Lightbulb className="h-4 w-4" />
              <span>
                {batchToggleLed.isPending
                  ? 'Atualizando LED...'
                  : suggestedBatchAction === 'led_on'
                  ? 'Ligar LED (Indoor)'
                  : 'Desligar LED (Indoor)'}
              </span>
            </Button>
          )}

          <Button type="button" variant="primary" onClick={handleOpenNew}>
            <Plus className="h-4 w-4" />
            <span>+ Nova Planta</span>
          </Button>
        </div>
      </div>

      {/* Barra de Filtro & Contagem */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(e) => setIncludeArchived(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span>Exibir colhidas/arquivadas</span>
        </label>

        <div className="flex items-center gap-2">
          <Badge variant="emerald" size="sm">
            <Sprout className="h-3 w-3" />
            <span>{plants.length} planta(s)</span>
          </Badge>
          {activeIndoorPlants.length > 0 && (
            <Badge variant="indigo" size="sm">
              {activeIndoorPlants.length} Indoor ativa(s)
            </Badge>
          )}
        </div>
      </div>

      {feedbackMsg && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          {feedbackMsg}
        </div>
      )}

      {isLoading ? (
        <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Carregando plantas da casa...
        </p>
      ) : isError ? (
        <EmptyState
          icon={<Sprout className="h-6 w-6" />}
          iconClassName="bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400"
          title="Erro ao carregar o diário de cultivo"
          description="Não foi possível buscar as plantas cadastradas no servidor."
        />
      ) : plants.length === 0 ? (
        <EmptyState
          icon={<Sprout className="h-6 w-6" />}
          iconClassName="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400"
          title="Nenhuma planta cadastrada ainda"
          description={
            includeArchived
              ? 'Não há plantas ativas, colhidas ou arquivadas no momento.'
              : 'Cadastre a primeira planta da casa para acompanhar regas, nutrientes, LED e evolução fotográfica.'
          }
          actionLabel="Cadastrar Primeira Planta"
          onAction={handleOpenNew}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {plants.map((plant) => (
            <PlantCard
              key={plant.id}
              plant={plant}
              onQuickCare={handleQuickCare}
              onToggleLed={handleToggleLed}
              onEdit={handleOpenEdit}
              onDelete={setDeletingPlant}
              isLedPending={pendingLedPlantId === plant.id}
            />
          ))}
        </div>
      )}

      <PlantFormModal
        open={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingPlant(null);
        }}
        plant={editingPlant}
      />

      <PlantCareLogModal
        open={Boolean(careTarget)}
        onClose={() => setCareTarget(null)}
        plant={careTarget?.plant ?? null}
        initialEventType={careTarget?.eventType ?? 'watering'}
      />

      <ConfirmDialog
        open={Boolean(deletingPlant)}
        onClose={() => setDeletingPlant(null)}
        onConfirm={handleConfirmDelete}
        title="Excluir planta?"
        description={
          deletingPlant
            ? `Tem certeza que deseja remover "${deletingPlant.name}" e todo o seu histórico de cuidados? Essa ação não pode ser desfeita.`
            : undefined
        }
        confirmLabel="Excluir"
        isLoading={deletePlant.isPending}
        variant="danger"
      />
    </div>
  );
}
