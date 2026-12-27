// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import type { PlantWithSummary } from '@health-tracker/shared';
import { PlantCard } from './PlantCard';

function makePlant(overrides: Partial<PlantWithSummary> = {}): PlantWithSummary {
  const nowIso = new Date().toISOString();
  return {
    id: 'plant-1',
    userId: 'user-1',
    name: 'Manjericão Genovese',
    species: 'Ocimum basilicum',
    environment: 'indoor',
    startedAt: nowIso,
    coverPhotoUrl: null,
    phase: 'vegetative',
    phaseStartedAt: nowIso,
    photoperiod: '18/6',
    customPhotoperiod: null,
    ledOnTime: '06:00',
    ledOffTime: '00:00',
    notes: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    latestWateringLog: null,
    latestNutrientLog: null,
    latestLedLog: null,
    firstPhotoLog: null,
    latestPhotoLog: null,
    logsCount: 0,
    ...overrides,
  };
}

describe('PlantCard', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('exibe metadados principais, indicadores e aciona ações rápidas (Rega, Nutriente, Foto, LED)', () => {
    const onQuickCare = vi.fn();
    const onToggleLed = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const plant = makePlant();

    render(
      <PlantCard
        plant={plant}
        onQuickCare={onQuickCare}
        onToggleLed={onToggleLed}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );

    expect(screen.getByText('Manjericão Genovese')).toBeTruthy();
    expect(screen.getByText('Ocimum basilicum')).toBeTruthy();
    expect(screen.getByText('Indoor')).toBeTruthy();
    expect(screen.getByText('Vegetativo')).toBeTruthy();
    expect(screen.getByText('18/6')).toBeTruthy();
    expect(screen.getByText('Dia 1 de vida')).toBeTruthy();
    expect(screen.getByText('LED sem registro')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /\+ Rega/i }));
    expect(onQuickCare).toHaveBeenCalledWith(plant, 'watering');

    fireEvent.click(screen.getByRole('button', { name: /\+ Nutriente/i }));
    expect(onQuickCare).toHaveBeenCalledWith(plant, 'nutrient');

    fireEvent.click(screen.getByRole('button', { name: /\+ Foto/i }));
    expect(onQuickCare).toHaveBeenCalledWith(plant, 'photo_update');

    fireEvent.click(screen.getByRole('button', { name: /Ligar LED/i }));
    expect(onToggleLed).toHaveBeenCalledWith(plant, expect.anything());

    fireEvent.click(
      screen.getByRole('button', { name: 'Editar planta Manjericão Genovese' }),
    );
    expect(onEdit).toHaveBeenCalledWith(plant);

    fireEvent.click(
      screen.getByRole('button', { name: 'Excluir planta Manjericão Genovese' }),
    );
    expect(onDelete).toHaveBeenCalledWith(plant);
  });

  it('exibe "Desligar LED" quando o último log de LED é led_on e oculta controles de LED em plantas Outdoor', () => {
    const nowIso = new Date().toISOString();
    const indoorOn = makePlant({
      latestLedLog: {
        id: 'led-1',
        plantId: 'plant-1',
        userId: 'user-1',
        eventType: 'led_on',
        plantPhase: 'vegetative',
        loggedAt: nowIso,
        waterVolumeMl: null,
        nutrientName: null,
        nutrientDosage: null,
        pruningAction: null,
        heightCm: null,
        photoUrl: null,
        notes: null,
        createdAt: nowIso,
      },
    });

    const { rerender } = render(
      <PlantCard
        plant={indoorOn}
        onQuickCare={vi.fn()}
        onToggleLed={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /Desligar LED/i })).toBeTruthy();

    const outdoorPlant = makePlant({
      id: 'plant-2',
      name: 'Tomate Cereja',
      environment: 'outdoor',
      photoperiod: 'natural',
    });

    rerender(
      <PlantCard
        plant={outdoorPlant}
        onQuickCare={vi.fn()}
        onToggleLed={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText('Outdoor')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /LED/i })).toBeNull();
  });
});
