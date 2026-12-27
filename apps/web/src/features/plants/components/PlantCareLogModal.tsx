import { useEffect, useState, type FormEvent } from 'react';
import {
  PLANT_LOG_EVENT_METADATA,
  PLANT_LOG_EVENT_TYPES,
  PLANT_PHASES,
  PLANT_PHASE_METADATA,
  createPlantLogSchema,
  updatePlantLogSchema,
  type Plant,
  type PlantLog,
  type PlantLogEventType,
  type PlantPhase,
} from '@health-tracker/shared';
import {
  Button,
  Field,
  Modal,
  Select,
  Textarea,
} from '../../../components/ui';
import {
  isoToLocalInput,
  localInputToISO,
  nowForLocalInput,
} from '../../../lib/date';
import { useCreatePlantLog, useUpdatePlantLog } from '../hooks/usePlants';
import { PlantPhotoField } from './PlantPhotoField';
import {
  resolveEffectOrigin,
  useCinematicEffects,
} from '../../../contexts/CinematicEffectsContext';

export type PlantCareLogModalProps = {
  open: boolean;
  onClose: () => void;
  plant: Pick<Plant, 'id' | 'name' | 'phase'> | null;
  initialEventType?: PlantLogEventType;
  logToEdit?: PlantLog | null;
};

export function PlantCareLogModal({
  open,
  onClose,
  plant,
  initialEventType = 'watering',
  logToEdit = null,
}: PlantCareLogModalProps) {
  const isEditing = Boolean(logToEdit);
  const createLog = useCreatePlantLog();
  const updateLog = useUpdatePlantLog();
  const { triggerEffect } = useCinematicEffects();

  const [eventType, setEventType] = useState<PlantLogEventType>(initialEventType);
  const [plantPhase, setPlantPhase] = useState<PlantPhase>('vegetative');
  const [loggedAtLocal, setLoggedAtLocal] = useState('');
  const [waterVolumeMl, setWaterVolumeMl] = useState('');
  const [nutrientName, setNutrientName] = useState('');
  const [nutrientDosage, setNutrientDosage] = useState('');
  const [pruningAction, setPruningAction] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [setAsCoverPhoto, setSetAsCoverPhoto] = useState(false);
  const [notes, setNotes] = useState('');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !plant) return;

    if (logToEdit) {
      setEventType(logToEdit.eventType);
      setPlantPhase(logToEdit.plantPhase);
      setLoggedAtLocal(isoToLocalInput(logToEdit.loggedAt));
      setWaterVolumeMl(
        logToEdit.waterVolumeMl != null ? String(logToEdit.waterVolumeMl) : '',
      );
      setNutrientName(logToEdit.nutrientName ?? '');
      setNutrientDosage(logToEdit.nutrientDosage ?? '');
      setPruningAction(logToEdit.pruningAction ?? '');
      setHeightCm(logToEdit.heightCm != null ? String(logToEdit.heightCm) : '');
      setPhotoUrl(logToEdit.photoUrl ?? null);
      setSetAsCoverPhoto(false);
      setNotes(logToEdit.notes ?? '');
    } else {
      setEventType(initialEventType);
      setPlantPhase(plant.phase);
      setLoggedAtLocal(nowForLocalInput());
      setWaterVolumeMl('');
      setNutrientName('');
      setNutrientDosage('');
      setPruningAction('');
      setHeightCm('');
      setPhotoUrl(null);
      setSetAsCoverPhoto(initialEventType === 'photo_update');
      setNotes('');
    }
    setErrorMsg(null);
  }, [open, plant, initialEventType, logToEdit]);

  if (!plant) return null;

  const parseOptionalInt = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const value = Number.parseInt(trimmed, 10);
    return Number.isNaN(value) ? null : value;
  };

  const parseOptionalFloat = (raw: string): number | null => {
    const trimmed = raw.trim().replace(',', '.');
    if (!trimmed) return null;
    const value = Number.parseFloat(trimmed);
    return Number.isNaN(value) ? null : value;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);

    const payload = {
      eventType,
      plantPhase,
      loggedAt: loggedAtLocal ? localInputToISO(loggedAtLocal) : undefined,
      waterVolumeMl:
        eventType === 'watering' || eventType === 'nutrient'
          ? parseOptionalInt(waterVolumeMl)
          : null,
      nutrientName:
        eventType === 'nutrient' ? nutrientName.trim() || null : null,
      nutrientDosage:
        eventType === 'nutrient' ? nutrientDosage.trim() || null : null,
      pruningAction:
        eventType === 'pruning' ? pruningAction.trim() || null : null,
      heightCm: parseOptionalFloat(heightCm),
      photoUrl: photoUrl || null,
      setAsCoverPhoto: Boolean(photoUrl && setAsCoverPhoto),
      notes: notes.trim() || null,
    };

    const parsed = isEditing
      ? updatePlantLogSchema.safeParse(payload)
      : createPlantLogSchema.safeParse(payload);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setErrorMsg(firstIssue?.message ?? 'Verifique os campos do registro.');
      return;
    }

    const submitOrigin = resolveEffectOrigin(
      event.currentTarget instanceof HTMLElement ? event.currentTarget : undefined,
    );

    try {
      if (isEditing && logToEdit) {
        await updateLog.mutateAsync({
          plantId: plant.id,
          logId: logToEdit.id,
          input: parsed.data,
        });
      } else {
        await createLog.mutateAsync({
          plantId: plant.id,
          input: parsed.data as Parameters<typeof createLog.mutateAsync>[0]['input'],
        });
        triggerEffect('plant_care', submitOrigin);
      }
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro ao registrar cuidado.',
      );
    }
  };

  const isPending = createLog.isPending || updateLog.isPending || isUploadingPhoto;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        isEditing
          ? `Editar Registro — ${plant.name}`
          : `Registrar Cuidado — ${plant.name}`
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Select
            id="care-event-type"
            label="Tipo de Evento"
            value={eventType}
            onChange={(e) => {
              const nextType = e.target.value as PlantLogEventType;
              setEventType(nextType);
              if (nextType === 'photo_update' && !isEditing) {
                setSetAsCoverPhoto(true);
              }
            }}
          >
            {PLANT_LOG_EVENT_TYPES.map((typeOption) => (
              <option key={typeOption} value={typeOption}>
                {PLANT_LOG_EVENT_METADATA[typeOption].icon}{' '}
                {PLANT_LOG_EVENT_METADATA[typeOption].label}
              </option>
            ))}
          </Select>

          <Select
            id="care-plant-phase"
            label="Fase no Registro"
            value={plantPhase}
            onChange={(e) => setPlantPhase(e.target.value as PlantPhase)}
          >
            {PLANT_PHASES.map((phaseOption) => (
              <option key={phaseOption} value={phaseOption}>
                {PLANT_PHASE_METADATA[phaseOption].icon}{' '}
                {PLANT_PHASE_METADATA[phaseOption].label}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field
            id="care-logged-at"
            type="datetime-local"
            label="Data e Hora"
            value={loggedAtLocal}
            onChange={(e) => setLoggedAtLocal(e.target.value)}
          />

          <Field
            id="care-height-cm"
            type="number"
            min="0"
            step="0.1"
            label="Altura Atual (cm)"
            value={heightCm}
            onChange={(e) => setHeightCm(e.target.value)}
            placeholder="Ex: 34.5"
          />
        </div>

        {(eventType === 'watering' || eventType === 'nutrient') && (
          <Field
            id="care-water-volume"
            type="number"
            min="0"
            step="1"
            label="Volume de Água / Solução (ml)"
            value={waterVolumeMl}
            onChange={(e) => setWaterVolumeMl(e.target.value)}
            placeholder="Ex: 500"
          />
        )}

        {eventType === 'nutrient' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field
              id="care-nutrient-name"
              label="Nome do Nutriente"
              value={nutrientName}
              onChange={(e) => setNutrientName(e.target.value)}
              placeholder="Ex: BioBloom, CalMag"
            />
            <Field
              id="care-nutrient-dosage"
              label="Dosagem"
              value={nutrientDosage}
              onChange={(e) => setNutrientDosage(e.target.value)}
              placeholder="Ex: 2 ml/L"
            />
          </div>
        )}

        {eventType === 'pruning' && (
          <Field
            id="care-pruning-action"
            label="Tipo de Manejo / Poda"
            value={pruningAction}
            onChange={(e) => setPruningAction(e.target.value)}
            placeholder="Ex: Poda apical (topping), LST, desfolhação"
          />
        )}

        <div className="space-y-2 rounded-xl border border-slate-200/70 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <PlantPhotoField
            label={
              eventType === 'photo_update'
                ? 'Foto da Evolução'
                : 'Foto Opcional'
            }
            photoUrl={photoUrl}
            onChange={setPhotoUrl}
            onUploadingChange={setIsUploadingPhoto}
          />

          {photoUrl && (
            <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs font-medium text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={setAsCoverPhoto}
                onChange={(e) => setSetAsCoverPhoto(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Definir esta foto como capa da planta
            </label>
          )}
        </div>

        <Textarea
          id="care-notes"
          label="Observações"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="pH, EC, reação das folhas, aparência..."
          rows={3}
        />

        {errorMsg && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
            {errorMsg}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isPending}
          >
            Cancelar
          </Button>
          <Button type="submit" variant="primary" disabled={isPending}>
            {isPending
              ? 'Salvando...'
              : isEditing
              ? 'Salvar Registro'
              : 'Registrar'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
