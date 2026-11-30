// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppointmentDetail } from '@health-tracker/shared';
import { AppointmentPrepTab } from './AppointmentPrepTab';
import * as appointmentHooks from '../hooks/useAppointments';

const createSectionMutateAsync = vi.fn();
const applyTemplateMutateAsync = vi.fn();
const updateSectionMutateAsync = vi.fn();
const deleteSectionMutateAsync = vi.fn();
const createItemMutateAsync = vi.fn();
const updateItemMutate = vi.fn();
const updateItemMutateAsync = vi.fn();
const deleteItemMutateAsync = vi.fn();

vi.mock('../hooks/useAppointments', () => ({
  useCreatePrepSection: vi.fn(),
  useApplyPrepTemplate: vi.fn(),
  useUpdatePrepSection: vi.fn(),
  useDeletePrepSection: vi.fn(),
  useCreatePrepItem: vi.fn(),
  useUpdatePrepItem: vi.fn(),
  useDeletePrepItem: vi.fn(),
}));

vi.mock('../utils/export-prep', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../utils/export-prep')>();
  return {
    ...actual,
    copyTextToClipboard: vi.fn().mockResolvedValue(true),
  };
});

function buildAppointment(overrides: Partial<AppointmentDetail> = {}): AppointmentDetail {
  return {
    id: 'apt-1',
    userId: 'user-1',
    specialty: 'Psiquiatria',
    professionalName: 'Dr. Lucas',
    appointmentAt: '2026-10-04T13:30:00.000Z',
    endTime: '2026-10-04T14:30:00.000Z',
    status: 'scheduled',
    visibility: 'personal',
    preNotes: null,
    postNotes: null,
    returnDate: null,
    attachments: [],
    createdAt: '2026-10-01T00:00:00.000Z',
    prepSummary: { sectionCount: 0, totalItems: 0, checkedItems: 0 },
    prepSections: [],
    ...overrides,
  };
}

describe('AppointmentPrepTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(appointmentHooks.useCreatePrepSection).mockReturnValue({
      mutateAsync: createSectionMutateAsync,
      isPending: false,
    } as any);
    vi.mocked(appointmentHooks.useApplyPrepTemplate).mockReturnValue({
      mutateAsync: applyTemplateMutateAsync.mockResolvedValue([]),
      isPending: false,
    } as any);
    vi.mocked(appointmentHooks.useUpdatePrepSection).mockReturnValue({
      mutateAsync: updateSectionMutateAsync,
      isPending: false,
    } as any);
    vi.mocked(appointmentHooks.useDeletePrepSection).mockReturnValue({
      mutateAsync: deleteSectionMutateAsync,
      isPending: false,
    } as any);
    vi.mocked(appointmentHooks.useCreatePrepItem).mockReturnValue({
      mutateAsync: createItemMutateAsync,
      isPending: false,
    } as any);
    vi.mocked(appointmentHooks.useUpdatePrepItem).mockReturnValue({
      mutate: updateItemMutate,
      mutateAsync: updateItemMutateAsync,
      isPending: false,
    } as any);
    vi.mocked(appointmentHooks.useDeletePrepItem).mockReturnValue({
      mutateAsync: deleteItemMutateAsync,
      isPending: false,
    } as any);
  });

  afterEach(() => {
    cleanup();
  });

  it('oferece template sugerido por especialidade quando não há abas', async () => {
    render(<AppointmentPrepTab appointment={buildAppointment()} />);

    const applyBtn = screen.getByRole('button', {
      name: /Usar modelo sugerido para Psiquiatria/i,
    });
    expect(applyBtn).toBeDefined();

    fireEvent.click(applyBtn);

    await waitFor(() => {
      expect(applyTemplateMutateAsync).toHaveBeenCalledWith('Psiquiatria');
    });
  });

  it('alterna item ao clicar no checkbox, remove com Toast Desfazer e restaura item', async () => {
    const appointment = buildAppointment({
      preNotes: 'Levar receita antiga',
      prepSummary: { sectionCount: 1, totalItems: 1, checkedItems: 0 },
      prepSections: [
        {
          id: 'sec-1',
          appointmentId: 'apt-1',
          userId: 'user-1',
          title: 'Sono e Imunidade',
          position: 0,
          createdAt: '2026-10-01T00:00:00.000Z',
          updatedAt: '2026-10-01T00:00:00.000Z',
          items: [
            {
              id: 'item-1',
              sectionId: 'sec-1',
              appointmentId: 'apt-1',
              userId: 'user-1',
              label: 'Relatar impacto da insônia',
              note: 'Mencionar resfriado',
              isChecked: false,
              position: 0,
              createdAt: '2026-10-01T00:00:00.000Z',
              updatedAt: '2026-10-01T00:00:00.000Z',
            },
          ],
        },
      ],
    });

    render(<AppointmentPrepTab appointment={appointment} />);

    // Bloco legado de preNotes aparece
    expect(screen.getByText('Anotações pré-consulta (legado)')).toBeDefined();

    // Toggle do checkbox
    const checkbox = screen.getByRole('checkbox', {
      name: /Marcar tópico: Relatar impacto da insônia/i,
    });
    fireEvent.click(checkbox);
    expect(updateItemMutate).toHaveBeenCalledWith({
      itemId: 'item-1',
      input: { isChecked: true },
    });

    // Remover item e desfazer via Toast
    const removeBtn = screen.getByRole('button', { name: 'Remover tópico' });
    fireEvent.click(removeBtn);

    await waitFor(() => {
      expect(deleteItemMutateAsync).toHaveBeenCalledWith('item-1');
    });

    const undoBtn = await screen.findByRole('button', { name: 'Desfazer' });
    fireEvent.click(undoBtn);

    await waitFor(() => {
      expect(createItemMutateAsync).toHaveBeenCalledWith({
        sectionId: 'sec-1',
        input: {
          label: 'Relatar impacto da insônia',
          note: 'Mencionar resfriado',
          isChecked: false,
          position: 0,
        },
      });
    });
  });

  it('adiciona novo tópico inline e copia roteiro como texto', async () => {
    const appointment = buildAppointment({
      prepSummary: { sectionCount: 1, totalItems: 0, checkedItems: 0 },
      prepSections: [
        {
          id: 'sec-1',
          appointmentId: 'apt-1',
          userId: 'user-1',
          title: 'Exames',
          position: 0,
          createdAt: '2026-10-01T00:00:00.000Z',
          updatedAt: '2026-10-01T00:00:00.000Z',
          items: [],
        },
      ],
    });

    render(<AppointmentPrepTab appointment={appointment} />);

    fireEvent.click(screen.getByRole('button', { name: /Adicionar tópico/i }));

    const labelInput = screen.getByPlaceholderText('O que você quer lembrar de falar?');
    fireEvent.change(labelInput, { target: { value: 'Pedir exame de vitamina D' } });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));

    await waitFor(() => {
      expect(createItemMutateAsync).toHaveBeenCalledWith({
        sectionId: 'sec-1',
        input: {
          label: 'Pedir exame de vitamina D',
          note: null,
        },
      });
    });

    fireEvent.click(screen.getByRole('button', { name: /Copiar como texto/i }));
    await waitFor(() => {
      expect(screen.getByText('Roteiro copiado como texto!')).toBeDefined();
    });
  });
});
