import { describe, expect, it } from 'vitest';
import type { AppointmentDetail } from '@health-tracker/shared';
import { formatAppointmentPrepAsText } from './export-prep';

describe('formatAppointmentPrepAsText', () => {
  it('formats header, sections, checked/unchecked markers, and optional notes', () => {
    const detail: AppointmentDetail = {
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
      prepSummary: { sectionCount: 2, totalItems: 2, checkedItems: 1 },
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
              note: 'Mencionar resfriado atual',
              isChecked: true,
              position: 0,
              createdAt: '2026-10-01T00:00:00.000Z',
              updatedAt: '2026-10-01T00:00:00.000Z',
            },
          ],
        },
        {
          id: 'sec-2',
          appointmentId: 'apt-1',
          userId: 'user-1',
          title: 'Exames',
          position: 1,
          createdAt: '2026-10-01T00:00:00.000Z',
          updatedAt: '2026-10-01T00:00:00.000Z',
          items: [],
        },
      ],
    };

    const output = formatAppointmentPrepAsText(detail);
    expect(output).toContain('Psiquiatria — Dr. Lucas');
    expect(output).toContain('Sono e Imunidade');
    expect(output).toContain('- [x] Relatar impacto da insônia — Mencionar resfriado atual');
    expect(output).toContain('Exames\n  (sem tópicos)');
  });

  it('falls back to legacy preNotes when no sections exist', () => {
    const detail: AppointmentDetail = {
      id: 'apt-2',
      userId: 'user-1',
      specialty: 'Clínico Geral',
      professionalName: 'Dra. Ana',
      appointmentAt: '2026-10-04T13:30:00.000Z',
      endTime: null,
      status: 'scheduled',
      visibility: 'personal',
      preNotes: 'Levar hemograma recente',
      postNotes: null,
      returnDate: null,
      attachments: [],
      createdAt: '2026-10-01T00:00:00.000Z',
      prepSummary: { sectionCount: 0, totalItems: 0, checkedItems: 0 },
      prepSections: [],
    };

    const output = formatAppointmentPrepAsText(detail);
    expect(output).toContain('Anotações pré-consulta');
    expect(output).toContain('Levar hemograma recente');
  });
});
