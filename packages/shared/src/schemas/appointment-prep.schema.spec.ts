import { describe, expect, it } from 'vitest';
import {
  DEFAULT_APPOINTMENT_PREP_TEMPLATE,
  appointmentPrepItemInputSchema,
  appointmentPrepSectionInputSchema,
  getAppointmentPrepTemplate,
  updateAppointmentPrepItemSchema,
  updateAppointmentPrepSectionSchema,
} from './appointment-prep.schema.js';

describe('appointment-prep.schema', () => {
  it('validates section creation and trims whitespace', () => {
    const parsed = appointmentPrepSectionInputSchema.parse({ title: '  Sono e Imunidade  ' });
    expect(parsed.title).toBe('Sono e Imunidade');
    expect(() => appointmentPrepSectionInputSchema.parse({ title: '   ' })).toThrow();
  });

  it('requires at least one field when updating section or item', () => {
    expect(() => updateAppointmentPrepSectionSchema.parse({})).toThrow();
    expect(() => updateAppointmentPrepItemSchema.parse({})).toThrow();
    expect(updateAppointmentPrepItemSchema.parse({ isChecked: true })).toEqual({ isChecked: true });
  });

  it('validates prep item input with optional note and position', () => {
    const parsed = appointmentPrepItemInputSchema.parse({
      label: 'Relatar impacto da insônia',
      note: 'Perguntar sobre ajuste de horário',
      isChecked: false,
      position: 0,
    });
    expect(parsed.label).toBe('Relatar impacto da insônia');
    expect(parsed.note).toBe('Perguntar sobre ajuste de horário');
  });

  it('resolves specialty templates ignoring case and accents with safe fallback', () => {
    expect(getAppointmentPrepTemplate('Psiquiatria')).toEqual([
      'Sono',
      'Medicações e Efeitos',
      'Humor e Sintomas',
      'Exames',
    ]);
    expect(getAppointmentPrepTemplate('clinico geral')).toEqual([
      'Sintomas Atuais',
      'Exames e Check-up',
      'Medicações e Receitas',
    ]);
    expect(getAppointmentPrepTemplate('Especialidade Desconhecida')).toEqual([
      ...DEFAULT_APPOINTMENT_PREP_TEMPLATE,
    ]);
    expect(getAppointmentPrepTemplate(null)).toEqual([...DEFAULT_APPOINTMENT_PREP_TEMPLATE]);
  });
});
