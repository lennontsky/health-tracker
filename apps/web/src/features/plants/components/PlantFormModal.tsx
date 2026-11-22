import { useEffect, useState, type FormEvent } from 'react';
import {
  PLANT_ENVIRONMENTS,
  PLANT_ENVIRONMENT_LABELS,
  PLANT_PHASES,
  PLANT_PHASE_METADATA,
  PLANT_PHOTOPERIODS,
  PLANT_PHOTOPERIOD_LABELS,
  createPlantSchema,
  updatePlantSchema,
  type Plant,
  type PlantEnvironment,
  type PlantPhase,
  type PlantPhotoperiod,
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
import { useCreatePlant, useUpdatePlant } from '../hooks/usePlants';
import { PlantPhotoField } from './PlantPhotoField';

export type PlantFormModalProps = {
  open: boolean;
  onClose: () => void;
  plant?: Plant | null;
};

export function PlantFormModal({ open, onClose, plant }: PlantFormModalProps) {
  const isEditing = Boolean(plant);
  const createPlant = useCreatePlant();
  const updatePlant = useUpdatePlant();

  const [name, setName] = useState('');
  const [species, setSpecies] = useState('');
  const [environment, setEnvironment] = useState<PlantEnvironment>('indoor');
  const [phase, setPhase] = useState<PlantPhase>('germination');
  const [photoperiod, setPhotoperiod] = useState<PlantPhotoperiod>('18/6');
  const [customPhotoperiod, setCustomPhotoperiod] = useState('');
  const [startedAtLocal, setStartedAtLocal] = useState('');
  const [phaseStartedAtLocal, setPhaseStartedAtLocal] = useState('');
  const [ledOnTime, setLedOnTime] = useState('');
  const [ledOffTime, setLedOffTime] = useState('');
  const [coverPhotoUrl, setCoverPhotoUrl] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    if (plant) {
      setName(plant.name);
      setSpecies(plant.species ?? '');
      setEnvironment(plant.environment);
      setPhase(plant.phase);
      setPhotoperiod(plant.photoperiod);
      setCustomPhotoperiod(plant.customPhotoperiod ?? '');
      setStartedAtLocal(isoToLocalInput(plant.startedAt));
      setPhaseStartedAtLocal(isoToLocalInput(plant.phaseStartedAt));
      setLedOnTime(plant.ledOnTime ?? '');
      setLedOffTime(plant.ledOffTime ?? '');
      setCoverPhotoUrl(plant.coverPhotoUrl ?? null);
      setNotes(plant.notes ?? '');
    } else {
      const nowLocal = nowForLocalInput();
      setName('');
      setSpecies('');
      setEnvironment('indoor');
      setPhase('germination');
      setPhotoperiod('18/6');
      setCustomPhotoperiod('');
      setStartedAtLocal(nowLocal);
      setPhaseStartedAtLocal(nowLocal);
      setLedOnTime('');
      setLedOffTime('');
      setCoverPhotoUrl(null);
      setNotes('');
    }
    setErrorMsg(null);
  }, [open, plant]);

  const handleEnvironmentChange = (nextEnv: PlantEnvironment) => {
    setEnvironment(nextEnv);
    if (!isEditing) {
      setPhotoperiod(nextEnv === 'outdoor' ? 'natural' : '18/6');
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);

    const payload = {
      name: name.trim(),
      species: species.trim() || null,
      environment,
      phase,
      photoperiod,
      customPhotoperiod:
        photoperiod === 'custom' ? customPhotoperiod.trim() || null : null,
      startedAt: startedAtLocal ? localInputToISO(startedAtLocal) : undefined,
      phaseStartedAt: phaseStartedAtLocal
        ? localInputToISO(phaseStartedAtLocal)
        : undefined,
      ledOnTime: environment === 'indoor' ? ledOnTime.trim() || null : null,
      ledOffTime: environment === 'indoor' ? ledOffTime.trim() || null : null,
      coverPhotoUrl: coverPhotoUrl || null,
      notes: notes.trim() || null,
    };

    const parsed = isEditing
      ? updatePlantSchema.safeParse(payload)
      : createPlantSchema.safeParse(payload);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setErrorMsg(firstIssue?.message ?? 'Verifique os campos informados.');
      return;
    }

    try {
      if (isEditing && plant) {
        await updatePlant.mutateAsync({ id: plant.id, input: parsed.data });
      } else {
        await createPlant.mutateAsync(
          parsed.data as Parameters<typeof createPlant.mutateAsync>[0],
        );
      }
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro ao salvar a planta.',
      );
    }
  };

  const isPending =
    createPlant.isPending || updatePlant.isPending || isUploadingPhoto;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar Planta' : 'Nova Planta'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <PlantPhotoField
          label="Foto de Capa"
          photoUrl={coverPhotoUrl}
          onChange={setCoverPhotoUrl}
          onUploadingChange={setIsUploadingPhoto}
        />

        <Field
          id="plant-name"
          label="Nome ou Apelido *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex: Northern Lights #1, Manjericão da Varanda"
          required
        />

        <Field
          id="plant-species"
          label="Espécie / Genética"
          value={species}
          onChange={(e) => setSpecies(e.target.value)}
          placeholder="Ex: Fotoperíodo, Automática, Ocimum basilicum"
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Select
            id="plant-environment"
            label="Ambiente"
            value={environment}
            onChange={(e) =>
              handleEnvironmentChange(e.target.value as PlantEnvironment)
            }
          >
            {PLANT_ENVIRONMENTS.map((env) => (
              <option key={env} value={env}>
                {PLANT_ENVIRONMENT_LABELS[env]}
              </option>
            ))}
          </Select>

          <Select
            id="plant-phase"
            label="Fase Atual"
            value={phase}
            onChange={(e) => setPhase(e.target.value as PlantPhase)}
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
          <Select
            id="plant-photoperiod"
            label="Fotoperíodo"
            value={photoperiod}
            onChange={(e) => setPhotoperiod(e.target.value as PlantPhotoperiod)}
          >
            {PLANT_PHOTOPERIODS.map((option) => (
              <option key={option} value={option}>
                {PLANT_PHOTOPERIOD_LABELS[option]}
              </option>
            ))}
          </Select>

          <Field
            id="plant-started-at"
            type="datetime-local"
            label="Início do Cultivo"
            value={startedAtLocal}
            onChange={(e) => setStartedAtLocal(e.target.value)}
          />
        </div>

        {photoperiod === 'custom' && (
          <Field
            id="plant-custom-photoperiod"
            label="Fotoperíodo Personalizado *"
            value={customPhotoperiod}
            onChange={(e) => setCustomPhotoperiod(e.target.value)}
            placeholder="Ex: 16/8 ou Luz mista 14h"
            required
          />
        )}

        {isEditing && (
          <Field
            id="plant-phase-started-at"
            type="datetime-local"
            label="Início da Fase Atual"
            value={phaseStartedAtLocal}
            onChange={(e) => setPhaseStartedAtLocal(e.target.value)}
          />
        )}

        {environment === 'indoor' && (
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200/70 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <Field
              id="plant-led-on"
              type="time"
              label="Ligar LED (meta)"
              value={ledOnTime}
              onChange={(e) => setLedOnTime(e.target.value)}
            />
            <Field
              id="plant-led-off"
              type="time"
              label="Desligar LED (meta)"
              value={ledOffTime}
              onChange={(e) => setLedOffTime(e.target.value)}
            />
          </div>
        )}

        <Textarea
          id="plant-notes"
          label="Aprendizados & Notas da Espécie"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Sensibilidade a fertilizantes, poda realizada, observações do substrato..."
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
              ? 'Salvar Alterações'
              : 'Cadastrar Planta'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
